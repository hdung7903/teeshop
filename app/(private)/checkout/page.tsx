"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command";
import { Check, ChevronsUpDown, Truck, Loader2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import Link from "next/link";
import { useAppSelector, useAppDispatch } from "@/redux/hooks";
import { formatCurrency } from "@/utils/format";
import { useEffect, useMemo, useState } from "react";
import {
  fetchVietnamProvinces,
  type ProvinceData,
} from "@/services/locationService";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api";
import { createOrder, quoteOrder } from "@/services/orderServices";
import { fetchCartItems } from "@/redux/cartSlice";
import type { CreateOrderRequest, OrderQuote } from "@/types/order";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

const isVietnamesePhone = (value: string) =>
  /^0[35789]\d{8}$/.test(value.replace(/\D/g, ""));

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const allCartItems = useAppSelector((s) => s.cart.items);
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const router = useRouter();

  // ?items=id1,id2 là các dòng giỏ hàng được chọn; không có thì thanh toán cả giỏ.
  const itemsParam = searchParams.get("items");
  const cartItems = useMemo(() => {
    if (!itemsParam) return allCartItems;
    const ids = itemsParam.split(",");
    return allCartItems.filter((item) => ids.includes(item.id));
  }, [allCartItems, itemsParam]);
  const orderItems = useMemo(
    () =>
      cartItems.map((item) => ({
        productVariantId: item.productVariantId,
        designId: item.productDesignId,
        quantity: item.quantity,
      })),
    [cartItems]
  );

  const [voucherCode, setVoucherCode] = useState("");
  const [quote, setQuote] = useState<OrderQuote | null>(null); // có giá trị khi mã giảm giá đã được áp dụng
  const [voucherError, setVoucherError] = useState("");
  const [isValidatingVoucher, setIsValidatingVoucher] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [recipientName, setRecipientName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [addressDetail, setAddressDetail] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<CreateOrderRequest["paymentMethod"]>("COD");

  const [provinces, setProvinces] = useState<ProvinceData[]>([]);
  const [provincesFailed, setProvincesFailed] = useState(false);
  const [selectedProvince, setSelectedProvince] = useState("");
  const [selectedWard, setSelectedWard] = useState("");
  const [openProvince, setOpenProvince] = useState(false);
  const [openWard, setOpenWard] = useState(false);
  const wards =
    provinces.find((p) => p.province === selectedProvince)?.wards ?? [];

  const phoneError =
    phone.trim() && !isVietnamesePhone(phone)
      ? "Số điện thoại không hợp lệ (10 chữ số, bắt đầu bằng 03, 05, 07, 08 hoặc 09)"
      : "";

  const subtotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discount = quote?.discountAmount ?? 0;
  const total = subtotal - discount;

  useEffect(() => {
    fetchVietnamProvinces()
      .then((data) => (data.length ? setProvinces(data) : setProvincesFailed(true)))
      // Dịch vụ địa chỉ bên ngoài có thể hỏng; khi đó khách tự gõ tỉnh và phường.
      .catch(() => setProvincesFailed(true));
  }, []);

  // Giỏ hàng thay đổi thì mức giảm cũ không còn đúng nữa.
  useEffect(() => setQuote(null), [orderItems]);

  async function applyVoucher() {
    const code = voucherCode.trim();
    setVoucherError("");
    setQuote(null);
    if (!code) return;

    setIsValidatingVoucher(true);
    const res = await quoteOrder({ orderItems, voucherCode: code });
    setIsValidatingVoucher(false);
    if (res.success && res.data) {
      setQuote(res.data);
      toast.success(`Đã giảm ${formatCurrency(res.data.discountAmount, "VND", "vi-VN")}`);
    } else {
      setVoucherError(errorText(res));
    }
  }

  async function handleCreateOrder() {
    if (!recipientName.trim() || !phone.trim() || !addressDetail.trim() || !selectedWard.trim() || !selectedProvince.trim()) {
      toast.error("Vui lòng điền đầy đủ thông tin giao hàng.");
      return;
    }
    if (voucherCode.trim() && !quote) {
      setVoucherError("Bấm “Áp dụng” để dùng mã này, hoặc xoá mã để đặt hàng không giảm giá");
      return;
    }

    setIsSubmitting(true);
    const res = await createOrder({
      recipientName: recipientName.trim(),
      recipientPhone: phone,
      recipientAddress: [addressDetail, selectedWard, selectedProvince].map((v) => v.trim()).join(", "),
      paymentMethod,
      orderItems,
      voucherCode: quote ? voucherCode.trim() : undefined,
    });
    if (!res.success || !res.data) {
      setIsSubmitting(false);
      toast.error(errorText(res));
      dispatch(fetchCartItems()); // giá hoặc tồn kho có thể vừa thay đổi
      return;
    }

    if (res.data.payment) {
      router.push(`/account/orders?pay=${res.data.orderId}`);
    } else {
      toast.success("Đặt hàng thành công!");
      router.push("/account/orders");
    }
    dispatch(fetchCartItems());
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <Link
              href="/cart"
              className="text-primary hover:underline mb-4 inline-block"
            >
              ← Quay lại giỏ hàng
            </Link>
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Thanh Toán
            </h1>
            <p className="text-muted-foreground">
              Hoàn tất đơn hàng của bạn {cartItems.length > 0 && `(${cartItems.reduce((n, i) => n + i.quantity, 0)} sản phẩm) - ${formatCurrency(total, "VND", "vi-VN")}`}
            </p>
          </div>

          {/* Empty cart warning */}
          {cartItems.length === 0 && !isSubmitting && (
            <Card className="text-center py-12">
              <CardContent>
                <Truck className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                <h2 className="text-xl font-semibold mb-2">Không có sản phẩm nào được chọn</h2>
                <p className="text-muted-foreground mb-4">
                  Vui lòng quay lại giỏ hàng và chọn sản phẩm để thanh toán
                </p>
                <Link href="/cart">
                  <Button>Quay lại giỏ hàng</Button>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Checkout form - only show if there are items */}
          {cartItems.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Checkout Form */}
            <div className="space-y-6">
              {/* Shipping Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    Thông Tin Giao Hàng
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="recipientName" className="mb-2">Họ và tên người nhận</Label>
                    <Input
                      id="recipientName"
                      placeholder="Nhập họ và tên"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="email" className="mb-2">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="example@email.com"
                      value={user?.email || ""}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone" className="mb-2">Số điện thoại</Label>
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="VD: 0901 234 567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className={
                        phoneError ? "border-red-500 focus:border-red-500" : ""
                      }
                    />
                    {phoneError && (
                      <p className="text-sm text-red-500 mt-1">{phoneError}</p>
                    )}
                  </div>
                  {provincesFailed ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="province" className="mb-2">Tỉnh/Thành phố</Label>
                        <Input
                          id="province"
                          value={selectedProvince}
                          onChange={(e) => setSelectedProvince(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="ward" className="mb-2">Phường/Xã</Label>
                        <Input
                          id="ward"
                          value={selectedWard}
                          onChange={(e) => setSelectedWard(e.target.value)}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="province" className="mb-2">Tỉnh/Thành phố</Label>
                        <Popover
                          open={openProvince}
                          onOpenChange={setOpenProvince}
                        >
                          <PopoverTrigger asChild>
                            <Button
                              id="province"
                              variant="outline"
                              role="combobox"
                              aria-expanded={openProvince}
                              className="w-full justify-between"
                            >
                              {selectedProvince || "Chọn tỉnh/thành phố"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Tìm kiếm tỉnh/thành phố..." />
                              <CommandEmpty>
                                Không tìm thấy tỉnh/thành phố.
                              </CommandEmpty>
                              <ScrollArea className="h-60">
                                <CommandGroup>
                                  {provinces.map((p) => (
                                    <CommandItem
                                      key={p.province}
                                      value={p.province}
                                      onSelect={() => {
                                        setSelectedProvince(p.province);
                                        setSelectedWard("");
                                        setOpenProvince(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          selectedProvince === p.province
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                      />
                                      {p.province}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </ScrollArea>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <Label htmlFor="ward" className="mb-2">Phường/Xã</Label>
                        <Popover open={openWard} onOpenChange={setOpenWard}>
                          <PopoverTrigger asChild>
                            <Button
                              id="ward"
                              variant="outline"
                              role="combobox"
                              aria-expanded={openWard}
                              className="w-full justify-between"
                              disabled={!selectedProvince}
                            >
                              {selectedWard || "Chọn phường/xã"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Tìm kiếm phường/xã..." />
                              <CommandEmpty>
                                Không tìm thấy phường/xã.
                              </CommandEmpty>
                              <ScrollArea className="h-60">
                                <CommandGroup>
                                  {wards.map((w) => (
                                    <CommandItem
                                      key={w.name}
                                      value={w.name}
                                      onSelect={() => {
                                        setSelectedWard(w.name);
                                        setOpenWard(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          selectedWard === w.name
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                      />
                                      {w.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </ScrollArea>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  )}
                  <div>
                    <Label htmlFor="address" className="mb-2">Địa chỉ chi tiết</Label>
                    <Input
                      id="address"
                      placeholder="Số nhà, tên đường, tòa nhà..."
                      value={addressDetail}
                      onChange={(e) => setAddressDetail(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Voucher */}
              <Card>
                <CardHeader>
                  <CardTitle>Mã Giảm Giá</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <Label htmlFor="voucher" className="mb-2">Nhập mã giảm giá</Label>
                      <Input
                        id="voucher"
                        value={voucherCode}
                        onChange={(e) => {
                          setVoucherCode(e.target.value);
                          setVoucherError("");
                          setQuote(null);
                        }}
                        placeholder="VD: CHAOBAN"
                        className={
                          voucherError
                            ? "border-red-500 focus:border-red-500"
                            : ""
                        }
                      />
                      {voucherError && (
                        <p className="text-sm text-red-500 mt-1">
                          {voucherError}
                        </p>
                      )}
                    </div>
                    <div className="flex items-end">
                      <Button
                        className="w-full"
                        type="button"
                        onClick={applyVoucher}
                        disabled={isValidatingVoucher}
                      >
                        {isValidatingVoucher ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Đang kiểm tra...
                          </>
                        ) : (
                          "Áp dụng"
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardHeader>
                  <CardTitle>Phương Thức Thanh Toán</CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={paymentMethod}
                    onValueChange={(v) =>
                      setPaymentMethod(v as CreateOrderRequest["paymentMethod"])
                    }
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem id="pay-cod" value="COD" />
                      <Label htmlFor="pay-cod">
                        Thanh toán khi nhận hàng (COD)
                      </Label>
                    </div>
                    <div className="flex items-center space-x-3">
                      <RadioGroupItem id="pay-online" value="ONLINE_PAYMENT" />
                      <Label htmlFor="pay-online">Chuyển khoản ngân hàng (quét mã QR)</Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Tóm Tắt Đơn Hàng</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Order Items */}
                  <div className="space-y-3">
                    {cartItems.map((item, index) => {
                      const line = quote?.items[index];
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3"
                        >
                          <img
                            src={item.image}
                            alt=""
                            className="h-14 w-14 rounded-md object-cover bg-muted"
                          />
                          <div className="flex-1">
                            <p className="font-medium">{item.name}</p>
                            <p className="text-sm text-muted-foreground">
                              SL: {item.quantity} • Kích thước: {item.size} •
                              Màu sắc: {item.color}
                            </p>
                            {!!line?.discountAmount && (
                              <p className="text-xs text-green-600 mt-1">
                                Giảm {formatCurrency(line.discountAmount, "VND", "vi-VN")} với mã {line.voucherCode}
                              </p>
                            )}
                          </div>
                          <span className="font-medium">
                            {formatCurrency(item.price * item.quantity, "VND", "vi-VN")}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Tạm tính</span>
                      <span>{formatCurrency(subtotal, "VND", "vi-VN")}</span>
                    </div>

                    {discount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Giảm giá</span>
                        <span>-{formatCurrency(discount, "VND", "vi-VN")}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Phí vận chuyển</span>
                      <span>Miễn phí</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Tổng cộng</span>
                      <span className="text-primary">
                        {formatCurrency(total, "VND", "vi-VN")}
                      </span>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    onClick={handleCreateOrder}
                    disabled={
                      isSubmitting || cartItems.length === 0 || !!phoneError
                    }
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Đang xử lý...
                      </>
                    ) : (
                      "Hoàn Tất Đơn Hàng"
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
}
