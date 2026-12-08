# Pet học tập và bảng xếp hạng Quiz-Hubt

Trạng thái: người dùng đã duyệt ngày 08/12/2026; triển khai trên nhánh `feature/pet`.

Phần bổ sung được người dùng yêu cầu trực tiếp: pet nổi ở góc màn hình, kéo được, chạm để nhảy và hiện câu thoại, cổ vũ khi chọn đúng. Triển khai dùng pet đang chọn, lưu vị trí theo tài khoản, hỗ trợ cảm ứng/bàn phím và thu gọn. Lời cổ vũ nhận kết quả từ máy chủ; thi thử vẫn chỉ phản hồi sau khi nộp.

## Yêu cầu đã có

Người dùng muốn pet đa dạng để chọn, nuôi bằng việc làm bài ôn tập/ôn thi, mỗi lần làm đúng được cộng XP, và có trang riêng cho pet cùng bảng xếp hạng. Mục tiêu là biến việc học thành tiến độ nuôi pet có thể nhìn thấy và so sánh.

## Hiện trạng đã kiểm tra

- React/TypeScript, React Router và Three.js ở frontend; Express, PostgreSQL và Prisma ở backend.
- `features/pet` có Cú Quiz 3D với 4 cấp, trang chủ và kết quả có thẻ pet. Tiến độ hiện nằm ở localStorage, không đủ tin cậy cho xếp hạng.
- `attemptService.saveAnswer` chấm câu trên máy chủ. `submitSession` chấm toàn bộ bài và lưu trong transaction. Các route có xác thực và kiểm tra chủ sở hữu phiên làm bài.
- Đang có các thay đổi chưa commit ngoài tính năng pet; phải giữ nguyên chúng.

## Cách tiếp cận

1. Tiếp tục localStorage: nhanh nhưng không đồng bộ, người dùng tự sửa XP và không có bảng xếp hạng đáng tin cậy.
2. Lưu pet và phần thưởng trên máy chủ, gắn vào luồng chấm hiện tại: đồng bộ tài khoản và ngăn cộng trùng. Đây là phương án đề xuất của người triển khai.
3. Tách thành dịch vụ game riêng: thêm vận hành không cần thiết cho quy mô tính năng này.

## Các lựa chọn đề xuất để duyệt

- Sáu loài: Cú, Mèo, Cáo, Thỏ, Gấu và Rồng. Hình 3D dựng riêng, khác hình dáng, màu và đặc điểm; không chỉ đổi màu một mẫu.
- Chọn pet đầu tiên miễn phí, có thể nhận và chuyển giữa sáu pet. Mỗi tài khoản chỉ nuôi một cá thể mỗi loài. Mỗi pet giữ XP riêng, đổi pet không mất tiến độ.
- Nếu chưa có pet khi mở trang hoặc bắt đầu phiên mới, tự nhận Cú mặc định để không chặn việc học. Phiên đang dở trước triển khai chưa gắn pet không nhận XP; giao diện giải thích và mời bắt đầu phiên mới để nuôi pet. Không gắn hồi tố để tránh phần thưởng mơ hồ.
- Một pet đồng hành được cố định cho mỗi phiên làm bài khi bắt đầu. Đổi pet trong trang bộ sưu tập chỉ ảnh hưởng phiên mới, tránh chuyển điểm giữa chừng.
- Mỗi câu đúng được 10 XP. Không còn thưởng +10 XP chỉ vì hoàn thành bài như bản cũ.
- Chỉ PRACTICE và MOCK_EXAM nhận XP trong phiên bản này. Flashcard không có thao tác tự đánh giá được tính XP; TEST và ASSIGNMENT chưa nằm trong yêu cầu.
- PRACTICE: cộng ngay lần đầu máy chủ ghi nhận câu đúng trong phiên đó. Sửa đáp án hoặc gửi lại không cộng thêm; câu sai được sửa đúng vẫn nhận một lần.
- MOCK_EXAM: chỉ cộng sau khi nộp bài. Không trả XP theo từng câu trước khi nộp vì sẽ tiết lộ đúng/sai.
- Có thể làm bài mới để tiếp tục nhận XP; không thêm giới hạn ngày hoặc hình phạt bỏ học chưa được yêu cầu.
- Dùng 4 cấp trưởng thành với mốc 0/100/300/700 XP, thêm phụ kiện và hoạt ảnh khi lên cấp.
- Xếp hạng người nuôi theo tổng XP tất cả pet; khi đổi pet thứ hạng không giảm. Đồng XP dùng quy tắc thứ tự ổn định; hiển thị rõ điểm bằng nhau và vị trí của bản thân.
- Bảng xếp hạng chỉ lộ tên hiển thị hoặc tên ẩn danh, pet đồng hành và XP; không lộ email, mã sinh viên hay dữ liệu bài làm.
- XP localStorage cũ không nhập vào bảng xếp hạng vì người dùng có thể sửa. XP máy chủ bắt đầu từ khi tính năng được áp dụng; không tự cộng lại toàn bộ lịch sử học.

## Trải nghiệm

Trang `/pets` dành cho người đã đăng nhập, có mục điều hướng “Pet của tôi” trên desktop và trong menu điện thoại.

```text
Pet của tôi                 [Bộ sưu tập] [Bảng xếp hạng]
Pet 3D đang nuôi    Tên / loài / cấp / XP / thanh tiến độ
                   “Đúng một câu, thêm 10 XP” [Ôn tập ngay]

Chọn bạn đồng hành
[Cú] [Mèo] [Cáo] [Thỏ] [Gấu] [Rồng]
Mỗi thẻ: ảnh, cấp, XP, nút nhận/chọn, trạng thái đang đồng hành

Bảng xếp hạng người nuôi
Hạng | Tên | Pet đồng hành | Tổng XP
Vị trí của bạn + danh sách có phân trang
```

Thẻ ở trang chủ và kết quả dùng dữ liệu máy chủ. Người chưa đăng nhập thấy giới thiệu và lời mời đăng nhập để nuôi pet. Màn hình ôn tập có phản hồi +XP nhỏ khi máy chủ xác nhận, không che câu hỏi; thi thử chỉ báo phần thưởng ở kết quả. Có trạng thái tải, rỗng, lỗi và thử lại. Giảm chuyển động theo cài đặt hệ thống, fallback khi không có WebGL, thao tác được bằng bàn phím.

## Dữ liệu và tính đúng đắn

- `UserPet`: chủ sở hữu, mã loài, XP, ngày nhận; unique theo chủ sở hữu và loài.
- Lựa chọn pet hiện tại gắn với tài khoản; `QuizAttempt` lưu pet được chọn cho phiên đó. Chỉ chọn pet thuộc người đang đăng nhập.
- Sổ thưởng lưu user/pet/attempt/question/XP/time, unique theo attempt và question. Dùng thao tác insert bỏ qua trùng và chỉ increment XP theo phần thưởng thực sự mới, trong cùng transaction.
- Không nhận số XP, độ đúng hay chủ sở hữu từ client. Phần thưởng được tính từ đáp án chấm ở máy chủ; API đọc kết quả không ghi thêm thưởng.
- Câu hỏi phải thuộc `questionOrder` của phiên, đáp án phải thuộc câu hỏi, phiên còn được phép trả lời. Khóa/điều kiện cập nhật đảm bảo gửi đáp án và nộp bài đồng thời không ghi sai trạng thái hay thưởng trùng.
- Nhận/chọn pet xử lý đồng thời an toàn. Phần thưởng tới đúng pet của phiên. Xóa tài khoản phải có quy tắc quan hệ tương thích với dữ liệu hiện tại.
- API tối thiểu: danh mục loài, bộ sưu tập của tôi, nhận pet, chọn pet, bảng xếp hạng. Lọc/trang và kích thước trang được giới hạn ở máy chủ. Không tạo endpoint cho client tự cộng XP.
- Có migration bổ sung, không reset hoặc xóa dữ liệu sẵn có. Kiểm tra môi trường cơ sở dữ liệu trước khi áp dụng; không chạy thay đổi lên production nếu chưa được phép triển khai.

## Phần người triển khai quyết định

Tên trường, đường dẫn API, cách chia component, màu và chi tiết hình 3D giữ phong cách Quiz hiện tại. Tái sử dụng lớp API, thông báo, xác thực và layout hiện có. Dùng lazy loading, tránh tạo sáu WebGL renderer đồng thời cho thẻ chọn; danh sách có preview nhẹ, chỉ pet chính dùng scene tương tác.

## Kiểm tra và giới hạn

Viết kiểm tra trước cho cộng XP/cộng trùng, gửi lại và đồng thời, đổi pet, cách ly người dùng, câu sai/câu ngoài phiên, chế độ thi thử không lộ kết quả, thứ tự và phân trang bảng xếp hạng. Kiểm tra Prisma/migration, build frontend và xem giao diện desktop/điện thoại. Luồng thật cần backend và cơ sở dữ liệu khả dụng; báo rõ phần chưa thể xác minh nếu thiếu kết nối.

Không thêm mua pet, tiền ảo, giao dịch, chat, mất XP vì nghỉ học hay hệ thống mùa giải trong phạm vi này. Không kích hoạt toàn bộ quy trình của sáu bộ skill cùng lúc.
