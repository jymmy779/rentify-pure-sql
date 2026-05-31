# Rentify - Hệ thống Quản lý Villa & Booking (Bản Pure SQL)

Hệ thống quản lý cho thuê villa đa chủ (Multi-tenant) mạnh mẽ, linh hoạt, được tối ưu hóa hoàn toàn cho cơ sở dữ liệu MySQL và lưu trữ hình ảnh đám mây Cloudinary.

## 🚀 Tính năng nổi bật

- **Quản lý đa chủ (Multi-tenant)**: Mỗi chủ sở hữu (Owner) quản lý hệ thống villa và khách hàng riêng biệt.
- **Lịch điều phối thông minh**: Theo dõi trạng thái Nhận/Trả phòng thời gian thực, trực quan hóa lịch đặt.
- **Giá theo mùa**: Cấu hình giá linh hoạt cho từng tháng, hỗ trợ giá cuối tuần (Thứ 6, Thứ 7, Chủ nhật).
- **Lưu trữ Cloudinary**: Tự động tối ưu hóa hình ảnh, tải lên nhanh chóng và hiển thị chất lượng cao.
- **Bộ mẫu xác nhận**: Tự động tạo nội dung xác nhận đặt phòng để gửi cho khách qua Zalo/Messenger.
- **Báo cáo chuyên nghiệp**: Xuất báo cáo doanh thu và thống kê (đang trong quá trình hoàn thiện các script hỗ trợ).

## 🛠 Công nghệ sử dụng

- **Frontend**: Next.js 15 (App Router), Tailwind CSS, Lucide Icons.
- **Backend**: Next.js API Routes, Knex.js (Query Builder).
- **Database**: MySQL 8.x.
- **Hình ảnh**: Cloudinary API (Upload & Transform).
- **Xác thực**: JWT (JSON Web Token), Bcrypt.

## 📁 Cấu trúc thư mục đã rút gọn

```text
/
├── database/           # Chứa các file khởi tạo cơ sở dữ liệu
│   ├── setup.mysql.sql # File thiết lập chính cho MySQL (Khuyên dùng)
│   └── legacy/         # Các script cũ hoặc cho các DB khác (PostgreSQL, MSSQL)
├── docs/               # Tài liệu dự án và các mẫu báo cáo (Word)
├── scripts/            # Các script Python hỗ trợ báo cáo và test API
├── src/
│   ├── app/            # Giao diện chính của ứng dụng (Next.js Pages)
│   ├── api/            # API backend xử lý logic
│   ├── context/        # Quản lý trạng thái (Auth, Notification)
│   ├── lib/            # Tiện ích dùng chung (db, utils, auth)
│   └── types/          # Định nghĩa kiểu dữ liệu TypeScript
└── public/             # Tài sản tĩnh (logos, icons)
```

## ⚙️ Hướng dẫn cài đặt

### 1. Cài đặt Dependencies
```bash
npm install
```

### 2. Cấu hình Cơ sở dữ liệu (MySQL)
- Tạo database mới trong MySQL.
- Chạy script tại: `database/setup.mysql.sql`.

### 3. Cấu hình Biến môi trường (.env.local)
Tạo file `.env.local` với các thông tin sau:
```env
# Database
DB_CLIENT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=rentify

# JWT
JWT_SECRET=your_jwt_secret_key

# Cloudinary (Bắt buộc để upload ảnh)
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
```

### 4. Chạy ứng dụng
```bash
npm run dev
```

## 📝 Lưu ý quan trọng
- Hệ thống sử dụng **UUID** được tạo từ code để đảm bảo tính tương thích cao nhất với MySQL.
- Tất cả các trường tiền tệ (Decimal) được API tự động ép kiểu về Số (Number) để tránh lỗi hiển thị chuỗi trên giao diện.
- Ngày tháng hiển thị trên UI đã được chuẩn hóa về định dạng `YYYY-MM-DD`.

## 📄 License
Dự án được phát triển cho mục đích quản lý nghỉ dưỡng cao cấp.