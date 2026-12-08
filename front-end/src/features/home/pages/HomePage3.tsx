import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight } from 'lucide-react';
import type { RootState } from '../../../store';
import type { Quiz } from '../../../types/quiz.types';
import { quizApi } from '../../../services/api/Quiz.api';
import { QuizCard } from '../../quizzes/components/QuizCard';
import { QuizCardSkeleton } from '../../quizzes/components/QuizCardSkeleton';

export default function PublishedQuizzesSection() {
  const userId = useSelector((state: RootState) => state.auth.user?.id);
  const [revision, setRevision] = useState(0);
  const key = `${userId || 'guest'}:${revision}`;
  const [resource, setResource] = useState<{ key: string; items: Quiz[]; error: string } | null>(null);
  useEffect(() => {
    let active = true;
    quizApi.getQuizzes({ page: 1, limit: 3 }).then(data => {
      if (active) setResource({ key, items: data.items, error: '' });
    }).catch(() => {
      if (active) setResource({ key, items: [], error: 'Không thể tải đề thi. Vui lòng thử lại.' });
    });
    return () => { active = false; };
  }, [key]);
  const current = resource?.key === key ? resource : null;
  return <section className="py-12 md:py-16 bg-white dark:bg-[#090D1A] border-y border-slate-200 dark:border-slate-800">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
        <div><h2 className="text-3xl font-bold text-slate-900 dark:text-white">Khám phá đề thi</h2><p className="mt-2 text-sm text-slate-500">Các đề đã xuất bản và hiện có thể truy cập bằng tài khoản của bạn.</p></div>
        <Link to="/explore" className="inline-flex min-h-11 items-center gap-2 text-indigo-600 font-semibold">Xem tất cả <ArrowRight className="w-4 h-4" /></Link>
      </div>
      {!current ? <div role="status" aria-label="Đang tải đề thi" className="grid md:grid-cols-3 gap-6">{[1, 2, 3].map(id => <QuizCardSkeleton key={id} />)}</div> : current.error ? <div role="alert" className="rounded-xl border border-red-200 p-5"><p>{current.error}</p><button type="button" className="mt-3 min-h-11 text-indigo-600 underline" onClick={() => setRevision(value => value + 1)}>Thử lại</button></div> : current.items.length ? <div className="grid md:grid-cols-3 gap-6">{current.items.map(quiz => <QuizCard key={quiz.id} quiz={quiz} />)}</div> : <p className="rounded-xl border p-6 text-slate-500">Chưa có đề thi được xuất bản phù hợp. Bạn có thể quay lại sau hoặc <Link to="/contact" className="text-indigo-600 underline">liên hệ hỗ trợ</Link>.</p>}
    </div>
  </section>;
}
