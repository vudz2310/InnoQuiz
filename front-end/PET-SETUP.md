# Pet học tập — feature/pet

Trang `/pets` dành cho tài khoản đã đăng nhập, truy cập qua mục **Pet của tôi**. Sáu loài Cú/Mèo/Cáo/Thỏ/Gấu/Rồng giữ tiến độ riêng. Trang chủ giới thiệu pet; trang kết quả hiển thị đúng pet đã gắn với phiên học, kể cả khi đã chọn pet khác.

## Pet đồng hành ở góc màn hình

Pet đã chọn xuất hiện trên các trang khi đăng nhập, kể cả màn hình làm bài. Kéo trực tiếp pet bằng chuột/cảm ứng để di chuyển; khi đặt tiêu điểm bằng Tab, dùng phím mũi tên để đổi vị trí. Vị trí được lưu riêng theo tài khoản trên trình duyệt. Thanh công cụ trên pet đã được ẩn theo chỉnh sửa giao diện hiện tại; quản lý pet tại `/pets`. Nếu trình duyệt đã lưu trạng thái thu gọn từ trước, nút dấu chân hiện lại pet.

Chạm hoặc nhấn Enter/Space để pet nhảy và hiện một câu thoại ngẫu nhiên, tránh lặp liền nhau. Khi máy chủ xác nhận câu đúng trong ôn tập, pet nhảy và cổ vũ; chỉ nói thêm +XP nếu máy chủ thực sự ghi thưởng. Không cổ vũ lặp lại cùng câu trong cùng phiên trình duyệt. Thi thử chỉ báo khi nộp bài. Pet của phiên được dùng khi cổ vũ, kể cả khi người dùng đã đổi bạn đồng hành.

Lời thoại tự đóng sau 6,5 giây, có thông báo cho trình đọc màn hình; hoạt ảnh tôn trọng cài đặt giảm chuyển động. Vị trí được giới hạn trong màn hình và chừa thanh điều hướng dưới 1024px; khung thoại nằm trong vùng nhìn thấy cả khi dùng điện thoại nằm ngang. Đã kiểm tra kéo, lưu vị trí, phím mũi tên, thu gọn/hiện lại và cổ vũ từ câu trả lời đúng qua API local.

## Quy tắc

- Đúng một câu trong PRACTICE hoặc MOCK_EXAM được 10 XP cho pet gắn với phiên lúc bắt đầu. Mỗi cặp phiên/câu hỏi chỉ nhận một lần, kể cả gửi lại hay nộp đồng thời.
- Ôn tập cộng khi đáp án đúng được lưu. Thi thử cộng khi nộp; không trả thông tin XP hoặc đúng/sai trước khi nộp.
- Cấp 1/2/3/4 bắt đầu ở 0/100/300/700 XP, lần lượt thêm khăn/kính/mũ.
- Mỗi tài khoản tự có Cú mặc định. Đón và chọn pet khác miễn phí, không mất tiến độ. Tổng XP của tất cả pet quyết định bảng xếp hạng; bằng XP cùng hạng, thứ tự ổn định và có phân trang.
- TEST/ASSIGNMENT/FLASHCARD không nhận XP. Phiên cũ chưa gắn pet và dữ liệu localStorage cũ không được cộng hồi tố. Phiên quá thời hạn cộng 15 giây dung sai bị từ chối và chuyển EXPIRED.
- Chưa có hạn mức học hằng ngày hoặc hệ thống chống cày qua nhiều phiên mới. Bảng xếp hạng dành cho động lực học tập, không dùng làm kết quả đánh giá chính thức.

## Cập nhật cơ sở dữ liệu trước khi chạy ứng dụng

Migration bổ sung: `quiz-backend/src/prisma/migrations/20261208040000_study_pets/migration.sql`.

```powershell
cd quiz-backend
npx prisma migrate deploy
npm run db:generate
```

Kiểm tra `DATABASE_URL` trỏ đúng môi trường dự định trước khi chạy. Lệnh migrate deploy áp dụng mọi migration còn thiếu, không riêng pet; cần kiểm tra lịch sử migration của môi trường. Chưa triển khai website lên production.

Khi sửa lỗi local ngày 08/12/2026, cơ sở dữ liệu cấu hình `BUILD_MODE=development` đã có các bảng ứng dụng nhưng không có lịch sử `_prisma_migrations`. Vì vậy chỉ SQL bổ sung pet đã được áp dụng trong một transaction, không chạy lại các migration khởi tạo. Cần baseline lịch sử hiện có trước khi dùng `migrate deploy` trên cơ sở dữ liệu này.

Khi chạy local, `.env.development` dùng `VITE_BASE_URL=/v1`; Vite chuyển `/v1` sang `http://127.0.0.1:3200`. Cấu hình này ngăn web local vô tình gọi API Vercel chưa có tính năng mới. `.env.development` là cấu hình riêng máy, không commit; cấu hình build production vẫn lấy biến môi trường triển khai.

Backend cung cấp `/v1/pets/me`, `/v1/pets/adopt`, `/v1/pets/active`, `/v1/pets/leaderboard` (cùng alias `/api/v1`); yêu cầu token hiện có. Không có API cho client tự cộng XP.

## Kiểm tra đã thực hiện

```powershell
cd quiz-backend
node --test tests/pet.test.js
$env:PET_TEST_USE_CONFIG='1'
node --test tests/pet.test.js tests/pet.integration.test.js
npx prisma validate
```

Kiểm tra tích hợp tạo schema tên ngẫu nhiên `pet_test_...`, kiểm tra ghi/xếp hạng/đồng thời rồi xóa đúng schema đã tạo trong `finally`; không ghi dữ liệu thử vào `public`. Cần tài khoản cơ sở dữ liệu có quyền tạo schema. Không đặt `PET_TEST_USE_CONFIG` nếu chỉ muốn chạy kiểm tra không dùng database.

```powershell
cd front-end
npm run build
npx eslint src/features/pet src/services/api/Pet.api.ts src/features/quizzes/pages/QuizResultPage.tsx
node scripts/pet-progress.test.mjs
```

Đã chạy 12 kiểm tra backend thành công; build, lint tập trung và kiểm tra tiến độ frontend thành công. Trình duyệt desktop và 390px đã xác minh nhận/chọn pet, xem trước mô hình, bảng xếp hạng, ôn tập đúng nhận 10 XP, nộp bài, tải lại không cộng trùng, và trang kết quả giữ đúng pet sau khi đổi bạn đồng hành. Dùng tài khoản và schema thử riêng.

`quiz-backend/tests/pet-preview.mjs` là máy chủ thử thủ công trên loopback 3219, tạo dữ liệu giả trong schema riêng; lệnh POST `/__cleanup` trên máy chủ thử đóng máy chủ và xóa schema đó. Để thử frontend với nó, dùng Vite proxy tạm tới 3219; không đưa proxy thử vào cấu hình ứng dụng chính.

Three.js nạp riêng cho pet 3D. Các thẻ bộ sưu tập dùng SVG nhẹ; không tạo sáu renderer đồng thời. Có fallback khi WebGL không hoạt động, giảm chuyển động và nút chơi bằng bàn phím.
