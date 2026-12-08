# Skill của dự án Quiz-Hubt

Cài ngày 08/12/2026 vào `.agents/skills`, phạm vi dự án. Mở Quiz-Hubt trong Codex; các skill có thể được phát hiện ở lượt tiếp theo. Nếu danh sách chưa cập nhật, mở chat mới trong dự án.

| Thứ tự | Nguồn | Số skill |
| --- | --- | ---: |
| 1 | [agent-skills](https://github.com/addyosmani/agent-skills) | 26 |
| 2 | [Superpowers](https://github.com/obra/superpowers) | 15 |
| 3 | [Impeccable](https://github.com/pbakaus/impeccable) | 1 |
| 4 | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 7 |
| 5 | [Ponytail](https://github.com/DietrichGebert/ponytail) | 6 |
| 6 | [Graphify](https://github.com/Graphify-Labs/graphify) | 1 |
| | Tổng | 56 |

Commit nguồn và danh sách đầy đủ nằm trong `skills-lock.json`. Giấy phép nằm trong `skill-licenses/`. Các thư mục skill chứa cả tài liệu tham chiếu và script đi kèm.

## Sử dụng

Gọi tên skill trong chat, ví dụ `$impeccable`, `$ui-ux-pro-max`, `$ponytail`, `$graphify`. Các skill Superpowers và agent-skills được chọn theo công việc; không chép toàn bộ hướng dẫn của chúng vào AGENTS.md.

Hai nguồn cùng có `test-driven-development`: bản agent-skills giữ tên gốc, bản Superpowers dùng `superpowers-test-driven-development`. Đã đổi tên trong frontmatter và các tham chiếu có tiền tố `superpowers:` tới skill này để tránh trùng lặp. Graphify dùng nội dung và tài liệu tham chiếu dành cho Codex từ cùng commit nguồn.

Đây là cài skill cấp dự án, không đăng ký plugin toàn máy. Hook, statusline và dịch vụ nền của các repo không tự bật. Cài skill không có nghĩa mọi quy trình của cả sáu bộ sẽ chạy đồng thời.

## Công cụ hỗ trợ trên Windows

Chạy từ thư mục gốc Quiz-Hubt:

```powershell
# Impeccable: launcher có kiểm tra checksum, tải engine khi cần
& ./.agents/skills/impeccable/scripts/impeccable.cmd --version

# UI/UX Pro Max: dùng Python có sẵn, không cần thêm thư viện
python .agents/skills/ui-ux-pro-max/scripts/search.py educational --domain product -n 1

# Graphify: môi trường Python riêng của dự án, không cài vào Python toàn máy
& ./.agents/bin/graphify.ps1 --help
```

Graphify được cài `graphifyy==0.9.128` trong `.agents/tools/graphify-venv`. Khi thực hiện skill Graphify trong dự án này, ưu tiên interpreter `.agents/tools/graphify-venv/Scripts/python.exe` và wrapper trên thay vì cài lại vào Python hệ thống. Chưa chạy lập bản đồ dự án; các gói tùy chọn cho PDF, video, MCP và dịch vụ ngoài chưa cài.

Khôi phục môi trường Graphify sau khi clone dự án sang máy Windows khác:

```powershell
python -m venv .agents/tools/graphify-venv
& ./.agents/tools/graphify-venv/Scripts/python.exe -m pip install graphifyy==0.9.128
```

`tools/`, `cache/` và Python bytecode được bỏ qua bởi Git. Không commit môi trường Python hoặc file thực thi tải về.
