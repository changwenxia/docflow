package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

var client = &http.Client{
	Timeout: 2 * time.Second,
	Transport: &http.Transport{
		MaxIdleConns:        100,
		MaxIdleConnsPerHost: 20,
		IdleConnTimeout:     90 * time.Second,
	},
}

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

func getJSON(url string, out any) error {
	resp, err := client.Get(url)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return fmt.Errorf("%s status %d", url, resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}
func homeHandler(w http.ResponseWriter, r *http.Request) {
	shopC := make(chan shopRes, 1)
	orderC := make(chan orderRes, 1)

	go func() {
		var s Shop
		err := getJSON("http://localhost:3000/internal/shop"+r.URL.Query().Get("shop"), &s)
		shopC <- shopRes{v: &s, err: err}
	}()

	go func() {
		var o Order
		err := getJSON("http://localhost:3000/internal/order"+r.URL.Query().Get("order"), &o)
		orderC <- orderRes{v: &o, err: err}
	}()

	sr := <-shopC
	vr := <-orderC

	degraded := []string{}
	var shopOut *Shop
	if sr.err != nil {
		degraded = append(degraded, "shop")
	} else {
		shopOut = sr.v
	}

	var orderOut *Order
	if vr.err != nil {
		degraded = append(degraded, "order")
	} else {
		orderOut = vr.v
	}

	if shopOut == nil && orderOut == nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(503)
		json.NewEncoder(w).Encode(map[string]any{
			"code":    20001,
			"message": "上游全部不可用",
		})
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{
		"code":    0,
		"message": "ok",
		"data": map[string]any{
			"shop":     shopOut,
			"degraded": degraded,
			"order":    orderOut,
		},
	})
}

func fetchBoth(ctx context.Context) (string, error) {
	type result struct {
		val string
		err error
	}

	ch := make(chan result, 2)

	go func() {
		ch <- result{val: callA(), err: nil}
	}()
	go func() {
		ch <- result{val: callB(), err: nil}
	}()

	select {
	case <-ctx.Done():
		return "", ctx.Err()
	case r := <-ch:
		return r.val, r.err
	}
}

func main() {
	http.HandleFunc("/hello", func(w http.ResponseWriter, r *http.Request) {
		name := r.URL.Query().Get("name")
		if name == "" {
			name = "world"
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"msg": "hello," + name})
	})
	http.HandleFunc("/api/home", homeHandler)
	if err := http.ListenAndServe(":3003", nil); err != nil {
		panic(err)
	}
}
