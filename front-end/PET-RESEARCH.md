# Pet học tập cho Quiz

> Bản mẫu localStorage bên dưới đã được thay thế bởi tính năng nhiều pet lưu trên máy chủ ở nhánh `feature/pet`. Quy tắc và hướng dẫn hiện tại nằm trong [PET-SETUP.md](PET-SETUP.md); phần dưới được giữ làm ghi chép nghiên cứu ban đầu.

## Kết quả nghiên cứu NhaiTOEIC

Kiểm tra trực tiếp https://nhaitoeic.com/ và các JavaScript công khai ngày 08/12/2026.

- Mascot trang chủ được tải riêng qua dynamic import, dựng bằng Three.js/WebGL; có fallback SVG khi không tạo được renderer.
- Hình được ghép từ các khối hình học, vật liệu toon, viền, mắt, má, tay chân và cây trên đầu. Component nhận `stage`, giới hạn 0–3. Trang chủ truyền cố định `stage: 1`; điều này chưa chứng minh cơ chế nuôi pet theo tài khoản ở phần đã đăng nhập.
- Có chớp mắt, chuyển động thở, nhìn theo con trỏ, kéo ngang xoay có giới hạn, click nhảy. Có ResizeObserver, IntersectionObserver, giảm chuyển động và thu hồi tài nguyên.
- Bundle mascot: https://nhaitoeic.com/_next/static/chunks/1-416bu9jlkiv.js
- Bundle Three.js đi kèm: https://nhaitoeic.com/_next/static/chunks/19alxw9dy-0pa.js
- Repo thư viện xác định được: https://github.com/mrdoob/three.js (MIT).
- Chưa tìm thấy repo công khai của website hoặc repo riêng của mascot. Không có căn cứ khẳng định mascot được lấy nguyên từ một repo mẫu. URL bundle có thể đổi khi website triển khai lại.

## Tích hợp trong Quiz

Cú Quiz là nhân vật riêng, dựng bằng Three.js từ hình học cơ bản; không sao chép mã mascot hoặc tài nguyên của website tham khảo. Nạp renderer riêng khi thẻ pet mở, có hình thay thế khi WebGL không khả dụng. Hiện ở trang chủ và trang kết quả, không đặt trong màn hình làm bài.

| Cấp | XP tối thiểu | Hình dáng |
| --- | ---: | --- |
| Cú nhỏ | 0 | Cú tím |
| Cú ham học | 100 | Thêm khăn |
| Cú thông thái | 300 | Thêm kính |
| Cú học giả | 700 | Thêm mũ tốt nghiệp |

Mỗi kết quả hoàn thành: 10 XP + 2 XP/câu đúng. Mỗi session chỉ tính một lần trong dữ liệu còn lưu. Tiến độ nằm ở localStorage, tách theo ID tài khoản hoặc khách; không đồng bộ thiết bị và không dùng cho xếp hạng/phần thưởng có giá trị. Xoá dữ liệu trình duyệt sẽ mất tiến độ. Đây là tiến độ được ghi nhận từ lúc tích hợp, không tổng hợp lại toàn bộ lịch sử trên máy chủ. Hai tab hoàn thành đồng thời có thể ghi đè nhau vì localStorage không hỗ trợ giao dịch.

Muốn dùng XP cho cạnh tranh hoặc đồng bộ thiết bị: chuyển việc cộng XP vào giao dịch hoàn thành session ở backend, đặt unique constraint theo userId/sessionId và trả tiến độ từ API. Không tin XP gửi từ client.

## Kiểm tra

- `npm run build`
- `npx eslint src/features/pet src/features/home/pages/index.tsx`
- `node scripts/pet-progress.test.mjs`
- Kiểm tra trình duyệt trang chủ trên desktop và chiều rộng 390px, nút chơi và thu gọn.

Luồng nộp bài với API/tài khoản thật chưa được kiểm tra end-to-end trong phiên này; logic ghi thưởng và tách tài khoản được kiểm tra độc lập bằng dữ liệu mô phỏng.
