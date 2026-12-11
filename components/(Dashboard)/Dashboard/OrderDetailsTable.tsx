/** @format */

"use client";

import { useState, useMemo } from "react";
import { TablePagination } from "@/components/Shared/TablePagination";
import Image from "next/image";
import { toast } from "sonner";
import { ChevronDown, Loader2 } from "lucide-react";
import {
  Order,
  OrderStatus,
  useUpdateOrderStatusMutation,
} from "@/redux/services/ordersAPI";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { TableSkeleton } from "@/components/Skeleton/TableSkeleton";

const FALLBACK_TRANSITIONS: Record<string, OrderStatus[]> = {
  pending: ["processing", "shipped", "delivered", "cancelled"],
  processing: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const getStatusColor = (status: string) => {
  const normalizedStatus = status.toLowerCase();
  switch (normalizedStatus) {
    case "delivered":
    case "completed":
      return "bg-green-100 text-green-700 border-green-200";
    case "shipped":
      return "bg-purple-100 text-purple-700 border-purple-200";
    case "processing":
      return "bg-blue-100 text-blue-700 border-blue-200";
    case "pending":
      return "bg-orange-100 text-orange-600 border-orange-200";
    case "rejected":
    case "cancelled":
      return "bg-red-100 text-red-600 border-red-200";
    default:
      return "bg-gray-100 text-gray-600 border-gray-200";
  }
};

// Helper function to format date
const formatDateTime = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function OrderDetailsTable({
  title = "Order Details",
  orders = [],
  totalCount = 0,
  itemsPerPage = 12,
  enablePagination = true,
  isLoading = false,
}: {
  title?: string;
  orders?: Order[];
  totalCount?: number;
  itemsPerPage?: number;
  enablePagination?: boolean;
  isLoading?: boolean;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [updateOrderStatus] = useUpdateOrderStatusMutation();

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  // Only show pagination if enabled AND total count is greater than items per page
  const showPagination = enablePagination && totalCount > itemsPerPage;

  // Calculate current page data
  const currentData = useMemo(() => {
    if (!showPagination) {
      return orders.slice(0, itemsPerPage);
    }
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return orders.slice(startIndex, endIndex);
  }, [orders, currentPage, itemsPerPage, showPagination]);

  const applyStatusUpdate = async (order: Order, nextStatus: OrderStatus) => {
    setUpdatingOrderId(order.id);
    try {
      const res = await updateOrderStatus({
        orderId: order.id,
        status: nextStatus,
      }).unwrap();
      toast.success(
        res?.message ||
          `Order #${order.id} marked as ${STATUS_LABELS[nextStatus] || nextStatus}`,
      );
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string } };
      toast.error(
        apiErr?.data?.message || "Failed to update order status. Please retry.",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSelectStatus = (order: Order, nextValue: string) => {
    const normalizedCurrent = order.status.toLowerCase();
    const nextStatus = nextValue.toLowerCase() as OrderStatus;
    if (nextStatus === normalizedCurrent) return;

    if (nextStatus === "cancelled") {
      setCancelTarget(order);
      return;
    }
    void applyStatusUpdate(order, nextStatus);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setCancelTarget(null);
    await applyStatusUpdate(target, "cancelled");
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-3xl shadow-[6px_6px_54px_0px_#0000000D] w-full">
      {title && (
        <h2 className="text-lg sm:text-xl font-bold text-foreground mb-4 sm:mb-6">
          {title}
        </h2>
      )}

      {isLoading ? (
        <TableSkeleton rowCount={itemsPerPage} />
      ) : currentData.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] sm:min-w-[800px]">
              <thead>
                <tr className="bg-[#F1F4F9] text-left">
                  <th className="py-3 px-4 sm:py-4 sm:px-6 rounded-l-xl text-foreground font-semibold text-sm">
                    Product Name
                  </th>
                  <th className="py-3 px-4 sm:py-4 sm:px-6 text-foreground font-semibold text-sm">
                    Delivery Details
                  </th>
                  <th className="py-3 px-4 sm:py-4 sm:px-6 text-foreground font-semibold text-sm">
                    Date - Time
                  </th>
                  <th className="py-3 px-4 sm:py-4 sm:px-6 text-foreground font-semibold text-sm">
                    Quantity
                  </th>
                  <th className="py-3 px-4 sm:py-4 sm:px-6 text-foreground font-semibold text-sm">
                    Amount
                  </th>

                  <th className="py-3 px-4 sm:py-4 sm:px-6 rounded-r-xl text-foreground font-semibold text-sm text-center">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {currentData.map((order) => {
                  const currentStatus = order.status.toLowerCase();
                  const allowedNext =
                    order.allowed_next_statuses ??
                    FALLBACK_TRANSITIONS[currentStatus] ??
                    [];
                  const isLocked = allowedNext.length === 0;
                  const isRowUpdating = updatingOrderId === order.id;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-gray-600 font-medium">
                        <div className="flex flex-col">
                          <span>{order.product_name}</span>
                          {order.customer_name && (
                            <span className="text-xs text-gray-400">
                              Customer: {order.customer_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-gray-600">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-gray-700 text-sm">
                            {order.delivery_full_address}
                          </span>
                          <span className="text-xs text-gray-500">
                            Area: {order.delivery_area}
                          </span>
                          <span className="text-xs text-gray-500">
                            Postal: {order.delivery_postal_code}
                          </span>
                          <span className="text-xs text-gray-500">
                            Phone: {order.delivery_phone}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-gray-600">
                        {formatDateTime(order.created_at)}
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-gray-600">
                        {order.quantity}
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-gray-600 font-semibold">
                        £{parseFloat(order.total_amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 sm:py-4 sm:px-6 text-center">
                        {isLocked ? (
                          <span
                            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize border ${getStatusColor(currentStatus)}`}
                          >
                            {STATUS_LABELS[currentStatus] || order.status}
                          </span>
                        ) : (
                          <div className="relative inline-flex items-center">
                            <select
                              aria-label={`Order ${order.id} status`}
                              value={currentStatus}
                              disabled={isRowUpdating}
                              onChange={(e) =>
                                handleSelectStatus(order, e.target.value)
                              }
                              className={`appearance-none pl-3 pr-7 py-1.5 rounded-full text-xs font-semibold capitalize border cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60 disabled:cursor-not-allowed ${getStatusColor(currentStatus)}`}
                            >
                              <option value={currentStatus}>
                                {STATUS_LABELS[currentStatus] || currentStatus}
                              </option>
                              {allowedNext.map((next) => (
                                <option
                                  key={next}
                                  value={next}
                                  className="bg-white text-gray-800"
                                >
                                  {STATUS_LABELS[next] || next}
                                </option>
                              ))}
                            </select>
                            {isRowUpdating ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin absolute right-2 pointer-events-none opacity-70" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 absolute right-2 pointer-events-none opacity-70" />
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {showPagination && (
            <TablePagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalCount}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      ) : (
        <div className="text-center py-10 sm:py-20 text-foreground flex flex-col items-center gap-4">
          <Image
            src="/images/empty-state.webp"
            alt="Empty State"
            width={150}
            height={150}
            className="sm:w-[200px] sm:h-[200px]"
          />
          <p>No order found.</p>
        </div>
      )}

      {/* Confirmation dialog before cancelling an order */}
      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Cancel Order #{cancelTarget?.id}?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel{" "}
              <span className="font-semibold text-foreground">
                {cancelTarget?.product_name} (x{cancelTarget?.quantity})
              </span>
              ? Stock will be restored automatically and this order status cannot
              be reverted once cancelled.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelTarget(null)}
            >
              Keep Order
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmCancel}
            >
              Yes, Cancel Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
