import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "../../../store";
import { quizApi } from "../../../services/api/Quiz.api";
import { categoryApi } from "../../../services/api/Category.api";
import type { QuizListResponse, Category } from "../../../types/quiz.types";
import { useDebounce } from "../../../hooks/useDebounce";
import { readQuizFilters } from "../quizDiscovery";

export const useQuizList = () => {
  const [params, setParams] = useSearchParams();
  const { search, categoryId: selectedCategory, majorId: selectedMajor, page } = readQuizFilters(params);
  const user = useSelector((state: RootState) => state.auth.user);
  const debouncedSearch = useDebounce(search, 400);
  const limit = 12;
  const [revision, setRevision] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [resource, setResource] = useState<{ key: string; data: QuizListResponse | null; error: string | null } | null>(null);
  const key = JSON.stringify([page, debouncedSearch, selectedCategory, selectedMajor, user?.id, revision]);
  useEffect(() => {
    let active = true;
    categoryApi.getCategories().then(data => { if (active) setCategories(data); })
      .catch(() => { if (active) setCategories([]); })
      .finally(() => { if (active) setCategoriesLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    quizApi.getQuizzes({ page, limit, search: debouncedSearch.trim() || undefined,
      categoryId: selectedCategory || undefined, majorId: selectedMajor || undefined,
    }).then(data => { if (active) setResource({ key, data, error: null }); })
      .catch(() => { if (active) setResource({ key, data: null, error: "Không thể tải danh sách bài thi." }); });
    return () => { active = false; };
  }, [key, page, debouncedSearch, selectedCategory, selectedMajor]);
  const current = resource?.key === key ? resource : null;
  const loading = !current || search !== debouncedSearch;
  const totalPages = current?.data?.totalPages || 1;
  function updateFilters(values: Record<string, string>) {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      for (const [name, value] of Object.entries(values)) {
        if (value) next.set(name, value); else next.delete(name);
      }
      return next;
    }, { replace: true });
  }
  function handlePageChange(newPage: number) {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      updateFilters({ page: String(newPage) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  return {
    quizzes: current?.data?.items || [], categories, total: current?.data?.total || 0,
    page, limit, totalPages, search, selectedCategory, selectedMajor,
    loading, categoriesLoading, error: current?.error || null,
    handleSearchChange: (value: string) => updateFilters({ search: value, page: "" }),
    handleSelectCategory: (value: string) => updateFilters({ categoryId: value, page: "" }),
    handlePageChange,
    handleResetFilter: () => updateFilters({ search: "", categoryId: "", majorId: "", page: "" }),
    refetchQuizzes: () => setRevision(value => value + 1),
  };
};
