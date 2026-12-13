package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

var client = &http.Client{Timeout: 2 * time.Second}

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
		return fmt.Errorf("status %d", resp.StatusCode)
	}
	return json.NewDecoder(resp.Body).Decode(out)
}

func main() {
	r := gin.Default()

	r.GET("/api/home", func(c *gin.Context) {
		shopC := make(chan shopRes, 1)
		orderC := make(chan orderRes, 1)

		go func() {
			var s Shop
			err := getJSON("http://localhost:3000/internal/shop"+c.Query("shop"), &s)
			shopC <- shopRes{v: &s, err: err}
		}()

		go func() {
			var o Order
			err := getJSON("http://localhost:3000/internal/order"+c.Query("order"), &o)
			orderC <- orderRes{v: &o, err: err}
		}()

		sr := <-shopC
		orr := <-orderC

		degraded := []string{}
		var shopOut *Shop
		var orderOut *Order

		if sr.err != nil {
			degraded = append(degraded, "shop")
		} else {
			shopOut = sr.v
		}

		if orr.err != nil {
			degraded = append(degraded, "order")
		} else {
			orderOut = orr.v
		}

		if shopOut == nil && orderOut == nil {
			c.JSON(503, gin.H{"code": 20001, "message": "上游全部不可用"})
			return
		}
		c.JSON(200, gin.H{
			"code":    0,
			"message": "ok",
			"data": gin.H{
				"shop":     shopOut,
				"degraded": degraded,
				"order":    orderOut,
			},
		})
	})

	r.GET("/ping", func(c *gin.Context) {
		c.JSON(200, gin.H{"msg": "pong"})
	})

	r.Run(":3002")
}
