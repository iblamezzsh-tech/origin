// Site copy in Russian, English and Uzbek. Keys match the data-i18n
// attributes in index.html. Uzbek uses U+02BB (ʻ) in oʻ and gʻ and
// U+02BC (ʼ) for the tutuq belgisi.
window.ORIGIN_I18N = {
  en: {
    title: "Origin · A private circle of builders",
    description: "Origin is a private circle of builders.",
    language: "Language",
    tagline: "A private circle of builders.",

    principles: "Principles",
    principle1: "Small by design.",
    principle2: "Execution over talk.",
    principle3: "Long-term relationships.",
    principle4: "Ideas that become real.",

    who: "Who belongs.",
    curiosity: "Intellectual curiosity",
    curiosityText: "Following a question further than anyone asked.",
    independence: "Independent thinking",
    independenceText: "Reaching your own conclusions and being able to explain them.",
    execution: "Execution",
    executionText: "Turning what you intend into work that exists.",
    integrity: "Integrity",
    integrityText: "Keeping your word when it costs you something.",
    humility: "Intellectual humility",
    humilityText: "Knowing the limits of what you understand, and changing your mind when you are wrong.",
    criteria:
      "Academic credentials, university rankings, certificates and financial background are not selection criteria.",

    how: "How it operates.",
    conversations: "Conversations.",
    conversationsText:
      "Small, private discussions about what each person is working through. Candor is expected. What is said inside stays inside.",
    projects: "Projects.",
    projectsText:
      "Members build together when their interests overlap. A project is judged by what exists at the end of it.",
    development: "Mutual development.",
    developmentText:
      "Direct feedback, shared knowledge and help from people who know your work. The relationships are meant to outlast any single project.",

    application: "Application.",
    note: "Write plainly. Specifics carry more weight than claims.",
    identity: "Name and age",
    name: "Name",
    age: "Age",
    current: "What are you currently building, learning, or thinking about seriously?",
    followThrough: "Describe a time you started something and followed it through.",
    disagreement: "What do you disagree with that most people around you accept?",
    collaboration: "What would you want to work on with a small group of strong people?",
    other: "Anything else (optional)",

    submit: "Submit application",
    submitting: "Submitting",
    required: "Required.",
    invalidAge: "Enter a valid age.",
    answerRequired: "An answer is required.",
    attention: (n) => (n === 1 ? "One answer needs attention." : `${n} answers need attention.`),
    sendFailed: "Your application was not sent. Please contact support via Telegram: @Shoxruxbekovich",
    received: "Application received.",
    receivedText: "It will be read in full.",

    footer: "Origin · Uzbekistan",
  },

  ru: {
    title: "Origin · Закрытый круг тех, кто создаёт",
    description: "Origin — закрытый круг тех, кто создаёт.",
    language: "Язык",
    tagline: "Закрытый круг тех, кто создаёт.",

    principles: "Принципы",
    principle1: "Нас мало — так задумано.",
    principle2: "Дело важнее слов.",
    principle3: "Отношения на годы.",
    principle4: "Идеи, ставшие реальностью.",

    who: "Кому здесь место.",
    curiosity: "Интеллектуальное любопытство",
    curiosityText: "Идти за вопросом дальше, чем от вас требовали.",
    independence: "Независимое мышление",
    independenceText: "Приходить к собственным выводам и уметь их объяснить.",
    execution: "Умение воплощать",
    executionText: "Доводить задуманное до результата, который можно увидеть.",
    integrity: "Порядочность",
    integrityText: "Держать слово, даже когда это вам чего-то стоит.",
    humility: "Интеллектуальная скромность",
    humilityText: "Знать границы своего понимания и менять мнение, если вы неправы.",
    criteria:
      "Дипломы, рейтинги университетов, сертификаты и материальное положение не служат критериями отбора.",

    how: "Как всё устроено.",
    conversations: "Разговоры.",
    conversationsText:
      "Закрытые обсуждения в узком кругу — о том, в чём каждый сейчас разбирается. Здесь ждут откровенности. Сказанное внутри остаётся внутри.",
    projects: "Проекты.",
    projectsText:
      "Когда интересы пересекаются, участники создают что-то вместе. О проекте судят по тому, что появилось в итоге.",
    development: "Взаимное развитие.",
    developmentText:
      "Прямая обратная связь, обмен знаниями и помощь людей, которые знают вашу работу. Эти отношения должны длиться дольше любого отдельного проекта.",

    application: "Заявка.",
    note: "Пишите просто. Конкретика весит больше, чем общие утверждения.",
    identity: "Имя и возраст",
    name: "Имя",
    age: "Возраст",
    current: "Что вы сейчас создаёте, изучаете или всерьёз обдумываете?",
    followThrough: "Расскажите о случае, когда вы что-то начали и довели до конца.",
    disagreement: "С чем вы не согласны из того, что принимает большинство людей вокруг вас?",
    collaboration: "Над чем вы хотели бы работать в небольшой группе сильных людей?",
    other: "Что-то ещё (необязательно)",

    submit: "Отправить заявку",
    submitting: "Отправляем",
    required: "Заполните поле.",
    invalidAge: "Проверьте возраст.",
    answerRequired: "Нужен ответ.",
    attention: (n) => {
      if (n === 1) return "Один ответ требует внимания.";
      const form = new Intl.PluralRules("ru").select(n);
      if (form === "one") return `${n} ответ требует внимания.`;
      if (form === "few") return `${n} ответа требуют внимания.`;
      return `${n} ответов требуют внимания.`;
    },
    sendFailed: "Заявка не отправлена. Пожалуйста, свяжитесь с поддержкой в Telegram: @Shoxruxbekovich",
    received: "Заявка получена.",
    receivedText: "Её прочитают целиком.",

    footer: "Origin · Узбекистан",
  },

  uz: {
    title: "Origin · Loyiha yaratadiganlarning yopiq davrasi",
    description: "Origin — loyiha yaratadiganlarning yopiq davrasi.",
    language: "Til",
    tagline: "Loyiha yaratadiganlarning yopiq davrasi.",

    principles: "Tamoyillar",
    principle1: "Kichik davra — ongli tanlov.",
    principle2: "Gapdan koʻr a amal.",
    principle3: "Uzoq muddatli munosabatlar.",
    principle4: "Roʻyobga chiqadigan gʻoyalar.",

    who: "Bu davra kimlar uchun.",
    curiosity: "Bilishga intilish",
    curiosityText: "Savolni sizdan kutilganidan ham chuqurroq oʻrganish.",
    independence: "Mustaqil fikrlash",
    independenceText: "Oʻz xulosangizga kelish va uni tushuntira olish.",
    execution: "Amalga oshirish",
    executionText: "Rejangizni koʻrsa boʻladigan natijaga aylantirish.",
    integrity: "Halollik",
    integrityText: "Sizga qimmatga tushganda ham soʻzingizda turish.",
    humility: "Intellektual kamtarlik",
    humilityText: "Bilimingiz chegarasini bilish va xato qilganingizda fikringizni oʻzgartirish.",
    criteria:
      "Diplomlar, universitet reytinglari, sertifikatlar va moddiy ahvol saralash mezoni hisoblanmaydi.",

    how: "Davra qanday ishlaydi.",
    conversations: "Suhbatlar.",
    conversationsText:
      "Har bir ishtirokchi hozir ustida bosh qotirayotgan masalalar yuzasidan tor doiradagi yopiq muhokamalar. Ochiq gapirish kutiladi. Ichkarida aytilgan gap ichkarida qoladi.",
    projects: "Loyihalar.",
    projectsText:
      "Qiziqishlari mos tushganda aʼzolar birgalikda ishlaydi. Loyiha oxirida nima yaratilganiga qarab baholanadi.",
    development: "Oʻzaro rivojlanish.",
    developmentText:
      "Ishingizni biladigan insonlarning ochiq fikr-mulohazasi, oʻzaro bilim almashish va yordam. Bu munosabatlar alohida bir loyihadan uzoqroq davom etishi kerak.",

    application: "Ariza.",
    note: "Oddiy yozing. Aniq misollar umumiy gaplardan salmoqliroq.",
    identity: "Ism va yosh",
    name: "Ism",
    age: "Yosh",
    current: "Hozir nima yaratyapsiz, nimani oʻrganyapsiz yoki nima haqida jiddiy oʻylayapsiz?",
    followThrough: "Biror ishni boshlab, uni oxiriga yetkazgan paytingiz haqida yozib bering.",
    disagreement: "Atrofingizdagi koʻpchilik qabul qiladigan qaysi fikrga qoʻshilmaysiz?",
    collaboration: "Kuchli insonlardan iborat kichik guruh bilan nima ustida ishlashni xohlardingiz?",
    other: "Qoʻshimcha fikrlar (ixtiyoriy)",

    submit: "Arizani yuborish",
    submitting: "Yuborilmoqda",
    required: "Toʼldirish shart.",
    invalidAge: "Yoshni tekshiring.",
    answerRequired: "Javob yozish shart.",
    attention: (n) => (n === 1 ? "Bitta javobni tekshiring." : `${n} ta javobni tekshiring.`),
    sendFailed: "Arizangiz yuborilmadi. Iltimos, Telegram orqali murojaat qiling: @Shoxruxbekovich",
    received: "Ariza qabul qilindi.",
    receivedText: "U toʻliq oʻqib chiqiladi.",

    footer: "Origin · Oʻzbekiston",
  },
};
