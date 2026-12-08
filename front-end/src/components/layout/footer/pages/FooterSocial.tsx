import { Link } from "react-router-dom";

export function FooterSocial() {
  return (
    <div>
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Kết nối & đóng góp</h3>
      <p className="mt-4 text-sm leading-6 text-slate-500 dark:text-slate-400">Gửi yêu cầu hỗ trợ hoặc theo dõi các đề xuất cải thiện Inno Quiz.</p>
      <div className="mt-4 flex flex-col items-start gap-3 text-sm">
        <Link to="/contact" className="text-indigo-600 dark:text-indigo-400 hover:underline">Liên hệ hỗ trợ</Link>
        <Link to="/feature-requests" className="text-indigo-600 dark:text-indigo-400 hover:underline">Đề xuất & lộ trình tính năng</Link>
      </div>
    </div>
  );
}
