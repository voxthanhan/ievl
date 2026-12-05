# IEVL · Giáo trình điện công nghiệp

Mô-đun **MĐ 14 · Trang bị điện** có 10 bài, theo [kế hoạch triển khai](./Implementation_plan.md). Trang đọc và màn chiếu lấy nội dung từ cùng một tệp bài MDX. Velite tạo dữ liệu bài học khi build và KaTeX hiển thị công thức trong bài đọc.

## Mở giáo trình

Yêu cầu Node.js 22 trở lên. Cài và chạy ứng dụng tại thư mục dự án.

```powershell
npm ci
npm run dev
```

Mở [danh mục mô-đun](http://localhost:3000/giao-trinh) rồi chọn bài và nút **Trình chiếu**. Dùng phím mũi tên, danh sách màn hoặc nút Trước/Tiếp để chuyển màn. Công cụ trình chiếu có phóng to, toàn màn hình, bút vẽ, hoàn tác và xóa chú thích. [MĐ 14.03](http://localhost:3000/giao-trinh/md-14-03-mot-vi-tri) có cả phần điều khiển một vị trí và nhiều vị trí.

## Chuyển Word sang bản MDX nháp

1. Giữ tài liệu gốc trong `docs/` ở máy biên tập. Các tệp Word gốc ở cấp thư mục này được Git bỏ qua. Đổi tệp `.doc` sang bản DOCX làm việc bằng Word. Tách phạm vi bài và dùng các style Heading 1–3 cho đề mục. Repository có [bản trích MĐ 14.03](<./docs/working/md-14-03-mot-vi-tri.docx>) để thử quy trình.
2. [Cài Pandoc](https://pandoc.org/installing.html) và thêm vào `PATH`, hoặc đặt `PANDOC_BIN` trỏ tới bản di động rồi chạy lệnh dưới đây.

   ```powershell
   npx tsx scripts/import-docx.ts "./docs/working/md-14-03-mot-vi-tri.docx" md-14-03-mot-vi-tri
   ```

3. Mỗi lượt nhập tạo thư mục riêng trong `.drafts/`. Đối chiếu số bảng, ô gộp, công thức, ký hiệu, hình và chú thích trong bản nháp với Word. Chuyển WMF và EMF sang PNG để trình duyệt hiển thị. Ghi chú trong bài đọc nếu Word thiếu hình hoặc có ký hiệu cần đối chiếu.
4. Cập nhật thông tin nguồn, nội dung và các màn chiếu trong bản MDX. Đưa bản đã biên tập vào `content/` và chép tài nguyên đã duyệt vào `public/images/lessons/<slug>/`. Đặt `source.localOnly` cho nguồn Word chỉ lưu ở máy biên tập và ghi số bảng đối chiếu vào `source.tables`. Giảng viên đối chiếu sơ đồ dựng từ thuyết minh với sơ đồ thực hành trước khi dùng tại xưởng.

## Kiểm tra trước khi phát hành

```powershell
npm run typecheck
npm run build
npm run check:site
```

Workflow [Verify MĐ 14 for Vercel](./.github/workflows/verify-md14.yml) build và kiểm tra đủ 10 bài khi có pull request hoặc push vào `main`. Kết nối GitHub của dự án Vercel tự tạo lượt triển khai khi có commit mới trên `main`. Bản production chờ workflow của đúng SHA thành công rồi mới build và phát hành.
