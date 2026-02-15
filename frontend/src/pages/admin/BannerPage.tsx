import { useEffect, useState } from 'react';
import AdminLayout from '@/components/layout/AdminLayout';
import { listBanners, createBanner, updateBanner, deleteBanner, type Banner } from '@/services/bannerApi';
import { Plus, Pencil, Trash2, Image as ImageIcon } from 'lucide-react';

const BannerPage = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Banner | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    image_url: '',
    link: '',
    sort_order: 0,
    is_active: true,
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchBanners = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listBanners();
      setBanners(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '배너 목록 조회 실패');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const handleOpenCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      image_url: '',
      link: '',
      sort_order: banners.length,
      is_active: true,
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (b: Banner) => {
    setEditing(b);
    setForm({
      title: b.title,
      description: b.description ?? '',
      image_url: b.image_url,
      link: b.link ?? '',
      sort_order: b.sort_order,
      is_active: b.is_active,
    });
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.image_url.trim()) {
      setError('제목과 이미지 URL은 필수입니다.');
      return;
    }
    try {
      setSubmitting(true);
      setError(null);
      const body = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url.trim(),
        link: form.link.trim() || null,
        sort_order: form.sort_order,
        is_active: form.is_active,
      };
      if (editing) {
        await updateBanner(editing.id, body);
      } else {
        await createBanner(body);
      }
      handleCloseModal();
      await fetchBanners();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '저장 실패');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('이 배너를 삭제하시겠습니까?')) return;
    try {
      setError(null);
      await deleteBanner(id);
      await fetchBanners();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '삭제 실패');
    }
  };

  return (
    <AdminLayout
      pageTitle="배너 관리"
      pageDescription="홈 상단 슬라이더 배너를 등록·수정·삭제합니다."
      headerActions={
        <button
          type="button"
          className="btn btn-primary d-flex align-items-center gap-2"
          onClick={handleOpenCreate}
          aria-label="배너 추가"
        >
          <Plus className="w-4 h-4" />
          배너 추가
        </button>
      }
    >
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          {error}
          <button type="button" className="btn-close" onClick={() => setError(null)} aria-label="닫기" />
        </div>
      )}

      {loading ? (
        <div className="d-flex justify-content-center py-5">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">로딩 중</span>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="card-body">
            {banners.length === 0 ? (
              <p className="text-muted mb-0">등록된 배너가 없습니다. 배너를 추가하면 홈 상단에 노출됩니다.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover">
                  <thead>
                    <tr>
                      <th>순서</th>
                      <th>썸네일</th>
                      <th>제목</th>
                      <th>링크</th>
                      <th>상태</th>
                      <th>관리</th>
                    </tr>
                  </thead>
                  <tbody>
                    {banners.map((b) => (
                      <tr key={b.id}>
                        <td>{b.sort_order}</td>
                        <td>
                          {b.image_url ? (
                            <img
                              src={b.image_url}
                              alt={b.title}
                              className="rounded"
                              style={{ width: 80, height: 40, objectFit: 'cover' }}
                            />
                          ) : (
                            <span className="text-muted"><ImageIcon className="w-4 h-4" /></span>
                          )}
                        </td>
                        <td>{b.title}</td>
                        <td className="text-break" style={{ maxWidth: 200 }}>
                          {b.link || '-'}
                        </td>
                        <td>
                          <span className={`badge ${b.is_active ? 'bg-success' : 'bg-secondary'}`}>
                            {b.is_active ? '노출' : '비노출'}
                          </span>
                        </td>
                        <td>
                          <div className="d-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary"
                              onClick={() => handleOpenEdit(b)}
                              aria-label="수정"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(b.id)}
                              aria-label="삭제"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{editing ? '배너 수정' : '배너 등록'}</h5>
                <button type="button" className="btn-close" onClick={handleCloseModal} aria-label="닫기" />
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">제목 *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      required
                      maxLength={200}
                      aria-label="제목"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">설명</label>
                    <textarea
                      className="form-control"
                      rows={2}
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      aria-label="설명"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">이미지 URL *</label>
                    <input
                      type="url"
                      className="form-control"
                      value={form.image_url}
                      onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
                      required
                      placeholder="https://..."
                      aria-label="이미지 URL"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">링크 (클릭 시 이동)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.link}
                      onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                      placeholder="/content/1 또는 URL"
                      aria-label="링크"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">표시 순서</label>
                    <input
                      type="number"
                      className="form-control"
                      value={form.sort_order}
                      onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) || 0 }))}
                      min={0}
                      aria-label="표시 순서"
                    />
                  </div>
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="banner-active"
                      checked={form.is_active}
                      onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                    />
                    <label className="form-check-label" htmlFor="banner-active">노출</label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={handleCloseModal}>
                    취소
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? '저장 중...' : editing ? '수정' : '등록'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default BannerPage;
