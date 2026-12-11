/** @format */

"use client";

import { useState, useMemo } from "react";
import OrderDetailsTable from "@/components/(Dashboard)/Dashboard/OrderDetailsTable";
import DashboardHeader from "@/components/Shared/DashboardHeader";
import { useGetOrdersQuery } from "@/redux/services/ordersAPI";

export default function OrdersPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: ordersResponse, isLoading } = useGetOrdersQuery();

  const statusTabs = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending" },
    { key: "processing", label: "Processing" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
    { key: "cancelled", label: "Cancelled" },
  ];

  // Filter orders based on status tab and search query
  const filteredOrders = useMemo(() => {
    if (!ordersResponse?.data.orders) return [];

    let list = ordersResponse.data.orders;
    if (statusFilter !== "all") {
      list = list.filter(
        (order) => order.status.toLowerCase() === statusFilter,
      );
    }

    if (!searchQuery.trim()) return list;

    const query = searchQuery.toLowerCase();
    return list.filter(
      (order) =>
        order.product_name.toLowerCase().includes(query) ||
        order.delivery_area.toLowerCase().includes(query) ||
        order.status.toLowerCase().includes(query) ||
        order.total_amount.includes(query) ||
        (order.customer_name || "").toLowerCase().includes(query),
    );
  }, [ordersResponse, searchQuery, statusFilter]);

  return (
    <>
      <DashboardHeader title="Retailer Dashboard" onSearch={setSearchQuery} />
      <div className="p-4 md:p-8 flex flex-col gap-4 sm:gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-lg sm:text-xl md:text-4xl font-bold text-foreground">
            Order Lists
          </h2>
          <div className="flex flex-wrap gap-2">
            {statusTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-primary text-white shadow-sm"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
        <OrderDetailsTable
          itemsPerPage={12}
          title=""
          orders={filteredOrders}
          totalCount={filteredOrders.length}
          isLoading={isLoading}
        />
      </div>
    </>
  );
}
