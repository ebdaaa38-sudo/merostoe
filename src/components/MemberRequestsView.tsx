import React, { useState } from 'react';
import { MessageSquare, Send, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ProductRequest,
  REQUEST_CATEGORY_LABELS,
  REQUEST_STATUS_META,
  RequestCategoryKey,
  formatTimestamp,
} from '../types/store';

interface MemberRequestsViewProps {
  requests: ProductRequest[];
  loading: boolean;
  user: User | null;
  onSignIn: () => Promise<void>;
  onCreateRequest: (payload: {
    authorName: string;
    itemName: string;
    category: RequestCategoryKey;
    details: string;
    budget: string;
    visibility: 'public' | 'private';
  }) => Promise<void>;
  onDeleteRequest: (id: string) => Promise<void>;
}

const REQUEST_CATEGORIES: RequestCategoryKey[] = [
  'trending',
  'household',
  'linens',
  'stainless',
  'makeup',
  'other',
];

export const MemberRequestsView: React.FC<MemberRequestsViewProps> = ({
  requests,
  loading,
  user,
  onSignIn,
  onCreateRequest,
  onDeleteRequest,
}) => {
  const [authorName, setAuthorName] = useState(user?.displayName || '');
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<RequestCategoryKey>('trending');
  const [details, setDetails] = useState('');
  const [budget, setBudget] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!user) {
      setFeedback({ type: 'err', text: 'يرجى تسجيل الدخول لإرسال طلبك.' });
      return;
    }

    const cleanAuthor = (authorName || user.displayName || 'عميلة ميرو').trim();
    const cleanItem = itemName.trim();

    if (cleanAuthor.length < 2) {
      setFeedback({ type: 'err', text: 'يرجى كتابة اسمك للعرض.' });
      return;
    }
    if (cleanItem.length < 2) {
      setFeedback({ type: 'err', text: 'يرجى كتابة اسم المنتج المطلوب.' });
      return;
    }

    setSubmitting(true);
    try {
      await onCreateRequest({
        authorName: cleanAuthor.slice(0, 60),
        itemName: cleanItem.slice(0, 120),
        category,
        details: details.trim().slice(0, 500),
        budget: budget.trim().slice(0, 40),
        visibility,
      });
      setItemName('');
      setDetails('');
      setBudget('');
      setFeedback({
        type: 'ok',
        text: 'تم إرسال طلبك بنجاح! سنبحث عن أفضل سعر له ونرد عليكِ هنا.',
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إرسال الطلب، حاولي مجدداً.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 md:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181615] mb-3">
          اطلبي منتج مش موجود
        </h1>
        <p className="text-sm sm:text-base text-[#625C53] leading-[1.85]">
          بتدوري على حاجة ترند أو منتج معين للبيت أو الميكب ومش ظاهر في المتجر؟ ابعتيلنا اسمه
          وتفاصيله هنا، وهنوفره لكِ في المتجر بأحلى سعر ممكن.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Request Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#181615]">طلب منتج جديد</h2>

          {!user && (
            <div className="bg-[#F5EEDF] border border-[#E6D7B6] rounded-sm p-4 space-y-3">
              <p className="text-xs text-[#181615] leading-relaxed">
                سجلي دخولك أو أنشئي حساباً لإرسال طلبك ومتابعة رد إدارة المتجر عليه.
              </p>
              <button
                type="button"
                onClick={onSignIn}
                className="w-full py-2.5 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#2E2A27] cursor-pointer"
              >
                تسجيل الدخول / إنشاء حساب
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">الاسم</label>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={60}
              placeholder={user?.displayName || 'مثال: سارة'}
              className="w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">اسم المنتج أو الترند</label>
            <input
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              maxLength={120}
              placeholder="مثال: منظم مكياج أكريليك دوار"
              className="w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">القسم</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RequestCategoryKey)}
                className="w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none cursor-pointer"
              >
                {REQUEST_CATEGORIES.map((k) => (
                  <option key={k} value={k}>
                    {REQUEST_CATEGORY_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                الميزانية التقريبية (اختياري)
              </label>
              <input
                type="text"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                maxLength={40}
                placeholder="مثال: 300 - 450 ج.م"
                className="w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              تفاصيل إضافية (اللون، المقاس، المواصفات)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              placeholder="اكتبي أي مواصفات مهمة لتوفير نفس القطعة اللي في بالك..."
              className="w-full px-3 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-2">ظهور الطلب</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`py-2 px-3 text-xs font-medium border rounded-sm cursor-pointer transition-colors ${
                  visibility === 'public'
                    ? 'bg-[#181615] text-white border-[#181615]'
                    : 'bg-[#FAF9F6] text-[#625C53] border-[#E6E1D7] hover:border-[#9E7C38]'
                }`}
              >
                عام في المتجر
              </button>
              <button
                type="button"
                onClick={() => setVisibility('private')}
                className={`py-2 px-3 text-xs font-medium border rounded-sm cursor-pointer transition-colors ${
                  visibility === 'private'
                    ? 'bg-[#181615] text-white border-[#181615]'
                    : 'bg-[#FAF9F6] text-[#625C53] border-[#E6E1D7] hover:border-[#9E7C38]'
                }`}
              >
                خاص للإدارة فقط
              </button>
            </div>
          </div>

          {feedback && (
            <p
              className={`text-xs rounded-sm p-3 border ${
                feedback.type === 'ok'
                  ? 'text-[#2A6F4E] bg-[#EEF6F2] border-[#BDDCCC]'
                  : 'text-[#8E3B46] bg-[#FBEFF0] border-[#E5C1C5]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            className={`w-full py-3 text-sm font-medium rounded-sm inline-flex items-center justify-center gap-2 transition-colors ${
              submitting || !user
                ? 'bg-[#C8C0B2] text-white cursor-not-allowed'
                : 'bg-[#181615] text-[#FAF9F6] hover:bg-[#9E7C38] cursor-pointer'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'جاري الإرسال...' : 'إرسال الطلب'}</span>
          </button>
        </form>

        {/* Community Requests Board */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E6E1D7] pb-3">
            <h2 className="font-display text-xl font-bold text-[#181615]">
              طلبات الزوار والعميلات
            </h2>
            <span className="text-xs text-[#625C53] tabular-nums">{requests.length} طلب</span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="bg-white border border-[#E6E1D7] p-5 rounded-sm animate-pulse space-y-2">
                  <div className="h-4 w-1/3 bg-[#F2EFE9]" />
                  <div className="h-5 w-2/3 bg-[#F2EFE9]" />
                </div>
              ))}
            </div>
          ) : requests.length === 0 ? (
            <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center">
              <MessageSquare className="w-8 h-8 text-[#9E7C38] stroke-[1.25] mx-auto mb-3" />
              <p className="font-semibold text-[#181615] text-sm mb-1">
                لا توجد طلبات مسجلة حتى الآن
              </p>
              <p className="text-xs text-[#625C53]">
                كوني أول من يطلب منتجاً أو ترنداً خاصاً في Mero Store.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E6E1D7] border border-[#E6E1D7] bg-white rounded-sm">
              {requests.map((req) => {
                const statusInfo = REQUEST_STATUS_META[req.status];
                const canDelete = user && user.uid === req.userId;
                return (
                  <article key={req.id} className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#625C53] mb-1.5">
                          <span className="font-medium text-[#181615]">{req.authorName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{REQUEST_CATEGORY_LABELS[req.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-medium ${statusInfo.tone}`}>{statusInfo.label}</span>
                          {req.visibility === 'private' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>خاص</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{formatTimestamp(req.createdAt)}</span>
                        </div>

                        <h3 className="text-base font-semibold text-[#181615] mb-1">
                          {req.itemName}
                        </h3>

                        {req.details && (
                          <p className="text-sm text-[#625C53] leading-relaxed mb-2">
                            {req.details}
                          </p>
                        )}

                        {req.budget && (
                          <p className="text-xs text-[#625C53]">
                            الميزانية المتوقعة: <span className="text-[#181615] font-medium">{req.budget}</span>
                          </p>
                        )}

                        {req.adminReply && (
                          <div className="mt-3 pt-3 border-t border-[#E6E1D7] text-xs text-[#181615]">
                            <span className="font-semibold text-[#9E7C38]">رد إدارة Mero Store: </span>
                            <span>{req.adminReply}</span>
                          </div>
                        )}
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(req.id)}
                          aria-label="حذف الطلب"
                          className="text-[#8E867B] hover:text-[#8E3B46] p-1.5 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
