import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, GraduationCap, Scissors } from 'lucide-react';
import { Locale } from '../core/types';
import { submitFeedbackLocal } from '../core/db';
import { pushPublicFeedbackToCloud } from '../core/cloudSync';

interface AcademySurfaceProps {
  locale: Locale;
}

const COURSES = [
  {
    id: 'course_basic',
    level: 'CƠ BẢN -> THỢ CHÍNH',
    titleVi: 'Khóa Barber Chicano Toàn Diện (3 Tháng)',
    titleEn: 'Full Chicano Barber Mastery (3 Months)',
    duration: '12 tuần · Thực hành 85% trên mẫu thật',
    tuition: '18.000.000 ₫',
    topics: ['Cầm kéo, lược & kiểm soát tông đơ', 'Kỹ thuật Low / Mid / High Skin Fade', 'Cạo khăn nóng tinh dầu & tạo dáng râu', 'Thực tập trực tiếp tại hệ thống 21 chi nhánh'],
  },
  {
    id: 'course_fade',
    level: 'NÂNG CAO',
    titleVi: 'Chuyên Sâu Skin Fade & Pompadour California',
    titleEn: 'Advanced Skin Fade & Pompadour Workshop',
    duration: '4 tuần · Kèm 1-1 bởi Master Barber',
    tuition: '9.500.000 ₫',
    topics: ['Chuyển sắc 0.0mm mượt không ngấn', 'Tattoo Hair & kẻ line chuẩn tỷ lệ', 'Chụp ảnh & quay Lookbook chuyên nghiệp'],
  },
  {
    id: 'course_chem',
    level: 'HÓA CHẤT',
    titleVi: 'Uốn Premlock, Side Part & Tẩy Nhuộm Khói',
    titleEn: 'Premlock Perm & Precision Color Lab',
    duration: '4 tuần · Công thức bảo vệ tóc thật',
    tuition: '11.000.000 ₫',
    topics: ['Phân tích chất tóc Việt & kiểm soát độ kiềm', 'Uốn Premlock, Con Sâu, Textured Layer', 'Khử vàng & pha màu Khói Bạc / Bạch Kim'],
  },
];

export const AcademySurface: React.FC<AcademySurfaceProps> = ({ locale }) => {
  const [selectedCourse, setSelectedCourse] = useState(COURSES[0].id);
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !studentPhone.trim()) return;
    const course = COURSES.find((c) => c.id === selectedCourse) ?? COURSES[0];
    const payload = {
      branchId: 'b_q1',
      category: 'Đăng ký Học viện Barber',
      authorName: `${studentName.trim()} (${studentPhone.trim()})`,
      authorRole: 'student',
      title: `Tư vấn khóa học: ${course.titleVi}`,
      content: `Học viên đăng ký nhận lộ trình ${course.titleVi} — SĐT: ${studentPhone.trim()}`,
    };
    await submitFeedbackLocal(payload);
    void pushPublicFeedbackToCloud(payload);
    setSubmitted(true);
    setStudentName('');
    setStudentPhone('');
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-6">
      <section className="bg-heritage-leather/95 border border-heritage-brass/30 rounded-2xl p-5 sm:p-7 space-y-2">
        <p className="text-xs font-mono text-heritage-brass uppercase tracking-wider flex items-center gap-2">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          <span>LIEM BARBER ACADEMY · SINCE 2015</span>
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-heritage-ivory">
          {locale === 'vi' ? 'Đào Tạo Nghệ Nhân Barber Chuẩn Chicano' : 'Chicano Barber Craft Academy'}
        </h1>
        <p className="text-sm text-heritage-parchment max-w-2xl">
          {locale === 'vi'
            ? 'Truyền nghề trực tiếp từ đội ngũ thợ kỳ cựu của hệ thống 21 chi nhánh. Cam kết thực hành mẫu thật mỗi ngày và cơ hội làm việc ngay tại chuỗi.'
            : 'Hands-on mentorship from senior barbers across our 21-branch network with daily live-model practice.'}
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COURSES.map((c) => {
          const active = c.id === selectedCourse;
          return (
            <article
              key={c.id}
              className={`bg-heritage-leather/95 rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                active ? 'border-heritage-brass' : 'border-heritage-ivory/12'
              }`}
            >
              <div className="space-y-2.5">
                <span className="inline-block px-2 py-0.5 rounded bg-heritage-brass/15 text-heritage-brass font-mono text-[10px] font-bold">
                  {c.level}
                </span>
                <h2 className="font-display text-lg font-bold text-heritage-ivory leading-snug">
                  {locale === 'vi' ? c.titleVi : c.titleEn}
                </h2>
                <p className="text-xs text-heritage-parchment">{c.duration}</p>
                <ul className="space-y-1.5 text-xs text-heritage-ivory pt-1">
                  {c.topics.map((tp) => (
                    <li key={tp} className="flex items-start gap-2">
                      <Scissors className="w-3.5 h-3.5 text-heritage-brass mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{tp}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-3 border-t border-heritage-ivory/10 flex items-center justify-between gap-2">
                <span className="font-mono text-base font-bold text-heritage-brass">{c.tuition}</span>
                <button
                  type="button"
                  onClick={() => setSelectedCourse(c.id)}
                  className={`btn-tactile px-3 h-9 rounded-lg text-xs font-bold ${
                    active ? 'bg-heritage-brass text-heritage-ink' : 'bg-heritage-ink border border-heritage-ivory/15 text-heritage-ivory'
                  }`}
                >
                  {active ? 'Đã chọn' : 'Chọn khóa'}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="bg-heritage-leather/95 border border-heritage-ivory/12 rounded-2xl p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-heritage-ivory flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-heritage-brass" aria-hidden="true" />
          <span>{locale === 'vi' ? 'Đăng Ký Nhận Lộ Trình & Học Phí Chi Tiết' : 'Request Syllabus & Tuition Guide'}</span>
        </h2>
        {submitted ? (
          <div className="p-4 rounded-xl bg-heritage-sageSoft border border-heritage-sage/40 flex items-center gap-3 text-sm text-heritage-ivory">
            <CheckCircle2 className="w-5 h-5 text-heritage-sage shrink-0" aria-hidden="true" />
            <span>Đã ghi nhận thông tin tư vấn học viện. Cố vấn đào tạo sẽ liên hệ bạn trong giờ làm việc.</span>
          </div>
        ) : (
          <form onSubmit={handleEnroll} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" required value={studentName} onChange={(e) => setStudentName(e.target.value)} placeholder="Họ tên học viên" className="h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm text-heritage-ivory" />
            <input type="tel" required value={studentPhone} onChange={(e) => setStudentPhone(e.target.value)} placeholder="Số điện thoại liên hệ" className="h-11 px-3.5 rounded-xl bg-heritage-ink border border-heritage-ivory/15 text-sm font-mono text-heritage-ivory" />
            <button type="submit" className="btn-tactile h-11 rounded-xl bg-heritage-brass text-heritage-ink font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-heritage-brassHover">
              <Award className="w-4 h-4" aria-hidden="true" />
              <span>Gửi Yêu Cầu Tư Vấn</span>
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
