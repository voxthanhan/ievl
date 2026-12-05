# IEVL · Giáo trình điện công nghiệp

Bản mẫu đầu tiên của giai đoạn 1 là **MĐ 14.03, mục 1**, theo [kế hoạch triển khai](./Implementation_plan.md). Trang đọc và màn chiếu lấy nội dung từ cùng một tệp bài MDX. Velite tạo dữ liệu bài học khi build và KaTeX hiển thị công thức trong bài đọc.

## Mở bài mẫu

Yêu cầu Node.js 22 trở lên. Cài và chạy ứng dụng tại thư mục dự án.

```powershell
npm ci
npm run dev
```

Mở [bài MĐ 14.03](http://localhost:3000/giao-trinh/md-14-03-mot-vi-tri). Chọn **Trình chiếu** để mở sáu màn. Dùng phím mũi tên, danh sách màn hoặc nút Trước/Tiếp để chuyển màn. Công cụ trình chiếu có phóng to, toàn màn hình, bút vẽ, hoàn tác và xóa chú thích.

## Chuyển Word sang bản MDX nháp

1. Giữ tài liệu gốc trong `docs/` ở máy biên tập. Các tệp Word gốc ở cấp thư mục này được Git bỏ qua. Đổi tệp `.doc` sang bản DOCX làm việc bằng Word. Tách phạm vi bài và dùng các style Heading 1–3 cho đề mục. Repository có [bản trích MĐ 14.03](<./docs/working/md-14-03-mot-vi-tri.docx>) để thử quy trình.
2. [Cài Pandoc](https://pandoc.org/installing.html) và thêm vào `PATH`, hoặc đặt `PANDOC_BIN` trỏ tới bản di động rồi chạy lệnh dưới đây.

   ```powershell
   npx tsx scripts/import-docx.ts "./docs/working/md-14-03-mot-vi-tri.docx" md-14-03-mot-vi-tri
   ```

3. Mỗi lượt nhập tạo thư mục riêng trong `.drafts/`. Duyệt Markdown, `ra-soat.md`, hình trong `assets/` và đối chiếu lại bảng, công thức, ký hiệu và số hình với Word. Lượt nhập mới giữ nguyên bản đã biên tập.
4. Cập nhật thông tin nguồn, nội dung và các màn chiếu trong bản MDX. Đưa bản đã biên tập vào `content/` và chép tài nguyên đã duyệt từ `assets/` vào `public/images/lessons/<slug>/`. Ba sơ đồ minh họa của bài mẫu có chú thích liên hệ Hình 3.1–3.3 và cần được giảng viên đối chiếu với sơ đồ thực hành. Các vị trí hình tương ứng trong bản Word nguồn thiếu hình nhúng.

## Kiểm tra trước khi phát hành

```powershell
npm run typecheck
npm run build
```

Kiểm tra trang đọc và trình chiếu trên máy chiếu của lớp. Giảng viên duyệt nội dung và ba sơ đồ minh họa của bài mẫu trước khi áp dụng quy trình cho các bài còn lại trong MĐ 14.
