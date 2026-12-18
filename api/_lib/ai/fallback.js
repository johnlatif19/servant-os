/**
 * Local template-based fallback when no AI provider is configured.
 * Never sends personal data anywhere.
 */
export function fallbackGenerate(prompt, type) {
  const p = (prompt || '').toLowerCase();

  if (type === 'topics' || p.includes('موضوع') || p.includes('topic')) {
    return {
      source: 'fallback',
      content: [
        '1. الإيمان في الحياة اليومية',
        '2. الصلاة كعلاقة شخصية',
        '3. خدمة الآخرين كتعبير عن المحبة',
        '4. القراءة الكتابية كعادة يومية',
        '5. مواجهة التحديات المدرسية بروح مسيحية',
      ].join('\n'),
      note: 'هذه اقتراحات عامة. راجعها مع كتاب مقدس ومراجع معتمدة.',
    };
  }

  if (type === 'questions' || p.includes('سؤال') || p.includes('question')) {
    return {
      source: 'fallback',
      content: [
        '1. ماذا يعني هذا الموضوع لحياتك اليومية؟',
        '2. كيف يمكنك تطبيقه هذا الأسبوع؟',
        '3. ما الصعوبات التي تواجهها في ذلك؟',
        '4. من يمكنك مشاركته معه؟',
      ].join('\n'),
      note: 'أسئلة عامة للنقاش. عدّلها حسب الفئة العمرية.',
    };
  }

  if (type === 'games' || p.includes('لعبة') || p.includes('game')) {
    return {
      source: 'fallback',
      content: [
        '1. لعبة "اعرف شخصاً جديداً" – بطاقات أسئلة خفيفة.',
        '2. لعبة "ترتيب الآيات" – تقسيم الفريق وترتيب آية.',
        '3. لعبة "تمثيل صامت" – تمثيل قصة كتابية.',
      ].join('\n'),
      note: 'ألعاب عامة. تأكد من ملاءمتها للفئة العمرية والمكان.',
    };
  }

  if (type === 'quiz' || p.includes('اختبار') || p.includes('quiz')) {
    return {
      source: 'fallback',
      content: [
        '1. س: كم عدد أسفار العهد الجديد؟ ج: 27.',
        '2. س: من كتب سفر الأعمال؟ ج: لوقا.',
        '3. س: ما أول وصية في العشر وصايا؟ ج: لا يكن لك آلهة أخرى.',
      ].join('\n'),
      note: 'أسئلة عامة. راجعها مع المصادر المعتمدة.',
    };
  }

  return {
    source: 'fallback',
    content: 'لا يوجد مزوّد AI مُعدّ. استخدم القوالب المحلية أو أضف مفتاح API مجاني.',
    note: 'Fallback mode',
  };
}