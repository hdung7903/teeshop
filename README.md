# TEECRAFT

Web bán quần áo và in áo thun theo yêu cầu. Frontend và backend nằm chung trong một dự án Next.js.

**Xem bản chạy thật: https://teeshop.hdung7903.id.vn**. Vào trang đăng nhập, bấm "Dùng thử bằng tài khoản demo" để đặt hàng thử. Thanh toán là giả lập, không có tiền thật nào được chuyển.

![Trang chủ](docs/home.jpg)

| Trang sản phẩm | Tự thiết kế áo | Quản trị |
| --- | --- | --- |
| ![Chọn màu và size theo tồn kho](docs/product.jpg) | ![Đặt hình và chữ lên áo](docs/design.jpg) | ![Doanh thu theo ngày](docs/admin.jpg) |

## Tính năng

**Khách hàng**

- Tìm và lọc sản phẩm, bộ lọc nằm trong URL nên gửi link hay bấm Back vẫn giữ nguyên
- Chọn màu và size theo đúng số còn trong kho
- Giỏ hàng, mã giảm giá, đặt hàng COD hoặc chuyển khoản
- Theo dõi, huỷ đơn và đánh giá sau khi nhận hàng
- Đặt hình và chữ lên áo, xem trước hai mặt rồi đặt in từ 1 chiếc

**Quản trị**

- Doanh thu theo ngày, danh sách phân loại sắp hết hàng, đơn chờ xác nhận
- Sản phẩm và biến thể, danh mục, mẫu in, kho hình, voucher, tài khoản
- Xử lý đơn theo từng bước và xuất phiếu in PDF

## Sơ đồ hệ thống

```mermaid
flowchart LR
  B[Trình duyệt] -->|HTTPS| P[Proxy của Coolify]
  P --> N
  subgraph D[Docker Compose]
    subgraph N[Next.js]
      R[Trang render ở server] --> S
      A[API trong app/api] --> S[Nghiệp vụ trong server/]
    end
    S -->|Drizzle ORM| DB[(PostgreSQL)]
  end
  BANK[SePay, tuỳ chọn] -.->|webhook báo có tiền| P
  S -.->|SMTP, tuỳ chọn| M[Email]
```

Một đơn chuyển khoản đi qua các bước sau:

```mermaid
sequenceDiagram
  actor K as Khách
  participant A as API
  participant DB as PostgreSQL
  K->>A: Đặt hàng (chỉ gửi mã phân loại và số lượng)
  A->>DB: Tính lại giá, trừ kho, tạo đơn trong một transaction
  A-->>K: Mã chuyển khoản, giữ hàng 15 phút
  alt Đã trả tiền
    K->>A: Webhook ngân hàng, hoặc nút giả lập ở bản demo
    A->>DB: Ghi nhận thanh toán đúng một lần
  else Quá 15 phút
    A->>DB: Huỷ đơn, trả hàng về kho
  end
```

## Chạy trên máy

Cần Node.js 22 trở lên. Không cần cài database: app dùng Postgres nhúng (PGlite), tự tạo bảng và nạp dữ liệu mẫu ở lần mở đầu tiên.

```bash
npm install
npm run dev
```

Mở http://localhost:3000

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Quản trị | admin@teecraft.local | Teecraft@123 |
| Khách hàng | khach@teecraft.local | Teecraft@123 |

Mã giảm giá: `CHAOBAN` (10%), `GIAM50K`, `INAO20` (chỉ áo in). Muốn làm lại từ đầu thì tắt app và xoá thư mục `.data`.

## Công nghệ

- Next.js 16 (App Router, Route Handlers), React 19, TypeScript, Tailwind CSS, shadcn/ui, Recharts, Redux Toolkit
- PostgreSQL + Drizzle ORM, validate bằng Zod
- Phiên đăng nhập lưu trong database, cookie httpOnly, mật khẩu băm bằng scrypt

```
app/api/    các API, mỗi route khai báo quyền public / user / admin
server/     nghiệp vụ: đơn hàng, tính giá, kho, đăng nhập, schema
services/   hàm gọi API từ giao diện
drizzle/    SQL tạo bảng
tests/      test tính giá và luồng mua hàng
docs/       ảnh trong README
```

Những điểm đáng xem:

- Giá, giảm giá và tồn kho luôn do máy chủ tính lại, không tin số liệu trình duyệt gửi lên ([server/orders.ts](server/orders.ts)).
- Trừ kho có điều kiện ngay trong câu `UPDATE` nên không bán quá số lượng khi nhiều người cùng mua.
- Đơn chuyển khoản giữ hàng 15 phút, quá hạn thì tự huỷ và trả lại kho.
- Webhook ngân hàng gửi trùng cũng chỉ được ghi nhận một lần.

## Kiểm tra

```bash
npm run typecheck
npm run build
npm test        # cần build trước, chạy trên database tạm
```

## Đưa lên mạng

Các biến môi trường nằm trong [.env.example](.env.example).

**Coolify** (web + PostgreSQL trong cùng `docker-compose.yml`):

1. Tạo resource từ repo này, Build Pack chọn **Docker Compose**.
2. Ở **Environment Variables**, đặt `NEXT_PUBLIC_BASE_URL` (ví dụ `https://shop.example.com`). Mật khẩu database và mật khẩu admin do Coolify tự sinh; xem mật khẩu admin ở biến `SERVICE_PASSWORD_ADMIN`.
3. Ở **Domains** của service `web`, điền domain kèm cổng trong container: `https://shop.example.com:3000`.
4. Deploy. Lần đầu app tự tạo bảng và nạp dữ liệu mẫu. Dữ liệu nằm trong volume `db`, deploy lại không mất.

Domain chỉ có `http` thì phải đặt thêm `INSECURE_COOKIES=true`, nếu không sẽ không đăng nhập được. Mật khẩu admin chỉ được áp dụng ở lần nạp dữ liệu đầu tiên, đổi biến sau đó không có tác dụng.

**Thanh toán demo:** không cần đăng ký dịch vụ nào. Mặc định trang chuyển khoản có nút giả lập khách đã trả tiền, không có tiền thật nào được chuyển.

**Chuyển khoản thật:** điền `BANK_*` và `SEPAY_API_KEY`, trỏ webhook SePay về `/api/payments/sepay`.

Ảnh sản phẩm mẫu lấy từ [Unsplash](https://unsplash.com/license).
