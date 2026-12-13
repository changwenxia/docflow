package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"math"
	"math/rand"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"sync"
	"syscall"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

var base = func() string {
	if v := os.Getenv("BFF_BASE"); v != "" {
		return v
	}
	return "http://localhost:3000"
}()

var transport = &http.Transport{
	DialContext: (&net.Dialer{
		Timeout:   800 * time.Millisecond,
		KeepAlive: 30 * time.Second,
	}).DialContext,
	MaxIdleConns:          100,
	MaxIdleConnsPerHost:   20,
	MaxConnsPerHost:       40,
	IdleConnTimeout:       90 * time.Second,
	TLSHandshakeTimeout:   2 * time.Second,
	ResponseHeaderTimeout: 1500 * time.Millisecond,
	ExpectContinueTimeout: 1 * time.Second,
	ForceAttemptHTTP2:     true,
}

var client = &http.Client{
	Timeout:   3 * time.Second,
	Transport: transport,
}

var logger = func() *slog.Logger {
	_ = os.MkdirAll("logs", 0o755)
	f, err := os.OpenFile("logs/app.log", os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0o644)
	if err != nil {
		panic(err)
	}
	return slog.New(slog.NewJSONHandler(f, nil))
}()

type Shop struct {
	ShopID   int    `json:"shopId"`
	ShopName string `json:"shopName"`
	Price    int    `json:"price"`
	Stock    int    `json:"stock"`
}

type Order struct {
	OrderNo string `json:"orderNo"`
	Status  string `json:"status"`
}

type shopRes struct {
	v   *Shop
	err error
}

type orderRes struct {
	v   *Order
	err error
}

type bucket struct {
	tokens float64
	last   time.Time
}

var (
	mu      sync.Mutex
	buckets = map[string]*bucket{}
	rate    = 0.5
	burst   = 30.0
)

func writeErr(w http.ResponseWriter, status int, code int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]any{
		"code":    code,
		"message": msg,
	})
}

func getJSON(ctx context.Context, url string, out interface{}) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return err
	}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("%s status %d", url, resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

func allow(key string) bool {
	mu.Lock()
	defer mu.Unlock()

	now := time.Now()
	b, ok := buckets[key]
	if !ok {
		b = &bucket{tokens: burst, last: now}
		buckets[key] = b
	}

	b.tokens = math.Min(burst, b.tokens+now.Sub(b.last).Seconds()*rate)
	b.last = now

	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

func withAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")

		if token == "" {
			writeErr(w, 401, 10001, "未登录")
			return
		}

		tk, err := jwt.Parse(token, func(t *jwt.Token) (any, error) {
			if t.Method != jwt.SigningMethodHS256 {
				return nil, fmt.Errorf("不支持的签名算法 %v", t.Method)
			}
			return []byte(os.Getenv("JWT_SECRET")), nil
		})

		if err != nil {
			if errors.Is(err, jwt.ErrTokenExpired) {
				writeErr(w, 401, 10003, "登录已过期")
				return
			}
			writeErr(w, 401, 10002, "签名错误")
			return
		}

		ctx := context.WithValue(r.Context(), "username", tk.Claims.(jwt.MapClaims)["username"])
		next(w, r.WithContext(ctx))
	}
}

func withLog(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		reqId := fmt.Sprintf("%d-%d", time.Now().UnixNano(), rand.Int63())
		w.Header().Set("x-request-id", reqId)

		next(w, r)

		logger.Info("request completed",
			"reqId", reqId,
			"method", r.Method,
			"path", r.URL.Path,
			"responseTime", time.Since(start).Milliseconds(),
		)
	}
}

func echoHandler(w http.ResponseWriter, r *http.Request) {
	name := r.URL.Query().Get("name")
	if name == "" {
		writeErr(w, 400, 10004, "参数name缺失")
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"code": 0,
		"data": name,
	})
}

func shopHandler(w http.ResponseWriter, r *http.Request) {
	var s Shop
	q := r.URL.Query().Get("shop")
	if err := getJSON(r.Context(), base+"/internal/shop"+q, &s); err != nil {
		writeErr(w, 503, 20001, "下游不可用")
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"code": 0,
		"data": s,
	})
}

func homeHandler(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2500*time.Millisecond)
	defer cancel()

	if !allow(clientIP(r)) {
		writeErr(w, 429, 40001, "请求过于频繁")
		return
	}

	shopC := make(chan shopRes, 1)
	orderC := make(chan orderRes, 1)

	go func() {
		var s Shop
		err := getJSON(ctx, base+"/internal/shop"+r.URL.Query().Get("shop"), &s)
		shopC <- shopRes{v: &s, err: err}
	}()

	go func() {
		var o Order
		err := getJSON(ctx, base+"/internal/order"+r.URL.Query().Get("order"), &o)
		orderC <- orderRes{v: &o, err: err}
	}()
	sr := <-shopC
	orr := <-orderC

	degraded := []string{}
	var shopOut *Shop
	if sr.err != nil {
		degraded = append(degraded, "shop")
	} else {
		shopOut = sr.v
	}

	var orderOut *Order
	if orr.err != nil {
		degraded = append(degraded, "order")
	} else {
		orderOut = orr.v
	}

	if shopOut == nil && orderOut == nil {
		writeErr(w, 503, 20001, "上游全部不可用")
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"code":    0,
		"message": "ok",
		"data": map[string]any{
			"shop":     shopOut,
			"order":    orderOut,
			"degraded": degraded,
		},
	})
}

func main() {
	mux := http.NewServeMux()

	mux.HandleFunc("/hello", func(w http.ResponseWriter, r *http.Request) {
		name := r.URL.Query().Get("name")
		if name == "" {
			name = "world"
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"msg": "hello," + name})
	})
	mux.HandleFunc("/echo", echoHandler)
	mux.HandleFunc("/api/shop", shopHandler)
	mux.HandleFunc("/api/home", withLog(withAuth(homeHandler)))
	// mux.HandleFunc("/api/batch", batchHandler)

	srv := &http.Server{
		Addr:              ":3004",
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	go func() {
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("监听失败", "err", err)
			panic(err)
		}
	}()
	logger.Info("服务已经启动", "addr", srv.Addr)

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	sig := <-quit
	logger.Info("收到退出信号", "signal", sig.String())

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := srv.Shutdown(ctx); err != nil {
		logger.Error("优雅关闭超时，强制关闭", "err", err)
		_ = srv.Close()
	}
	logger.Info("服务已退出")
}
