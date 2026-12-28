import { createFileRoute, notFound } from "@tanstack/react-router";
import { PageTitle } from "../../components/store";
import { useLang } from "../../lib/i18n";
import { SITE_URL, pick } from "../../lib/site";

type Block = { h?: string; p: string[] };
type Page = { title_ar: string; title_en: string; ar: Block[]; en: Block[] };

const PAGES: Record<string, Page> = {
  about: {
    title_ar: "حكايتنا",
    title_en: "Our story",
    ar: [
      { p: ["من شغفنا بالجودة والتميز، بدأت حكاية سهيل للعسل؛ رحلة نبحث فيها عن العسل النادر والاستثنائي، وننتقي من أجود مصادره أندر أنواعه وأكثرها تميزا."] },
      { p: ["نرى في العسل أكثر من مذاق مميز، فهو انعكاس لأصالة مصدره وجودته وتميزه."] },
      { p: ["من هنا، نحرص على تقديم مجموعة منتقاة من أندر أنواع العسل وأفخرها، إلى جانب خلطاتنا الخاصة التي يطورها ويعدها مختصون، وفق معايير تجمع بين الخبرة ودقة الاختيار وتناسق المذاق."] },
      { p: ["في سهيل، لا نقدم مجرد عسل، بل نحتفي بتجربة استثنائية تجمع بين ثراء الطبيعة وتنوعها وفخامة الاختيار، وتليق بمن يبحثون عن التميز في كل تفصيل."] },
      { p: ["سهيل للعسل… حيث تلتقي الندرة بالفخامة."] },
    ],
    en: [
      { p: ["Suhail Honey began with a passion for quality and excellence: a journey in search of rare, exceptional honey, choosing the rarest and most distinctive kinds from the finest sources."] },
      { p: ["To us, honey is more than a fine taste. It reflects the authenticity, quality and character of where it comes from."] },
      { p: ["That is why we offer a curated selection of the rarest and finest honeys, alongside our own blends, developed and prepared by specialists to standards that bring together experience, careful selection and balanced flavour."] },
      { p: ["At Suhail, we do not offer just honey. We celebrate an exceptional experience that brings together the richness and variety of nature with refined choice, made for those who seek excellence in every detail."] },
      { p: ["Suhail Honey… where rarity meets luxury."] },
    ],
  },
  delivery: {
    title_ar: "التوصيل",
    title_en: "Delivery",
    ar: [
      { p: ["نوصل داخل قطر خلال 1 إلى 3 أيام عمل بعد تأكيد الطلب هاتفيا أو عبر واتساب."] },
      { h: "رسوم التوصيل", p: ["تختلف الرسوم حسب المنطقة وتظهر قبل تأكيد الطلب. التوصيل مجاني للطلبات التي تتجاوز الحد المعلن في أعلى الموقع."] },
      { h: "مواعيد التوصيل", p: ["يمكنك اختيار الفترة المفضلة: صباحا أو عصرا أو مساء، وسيتواصل معك المندوب قبل الوصول."] },
      { h: "الشحن إلى دول الخليج", p: ["نشحن إلى السعودية والإمارات والكويت والبحرين وعمان عبر أرامكس خلال 2 إلى 5 أيام عمل. تحسب الرسوم حسب وزن الطلب وتظهر قبل الدفع، والدفع لطلبات الخليج مسبقا بالبطاقة أو Apple Pay أو مدى أو كي نت أو بنفت.", "قد تطبق الجمارك في بلد الاستلام رسوما أو اشتراطات على المنتجات الغذائية."] },
    ],
    en: [
      { p: ["We deliver across Qatar within 1 to 3 working days after confirming your order by phone or WhatsApp."] },
      { h: "Delivery fees", p: ["Fees depend on your area and are shown before you place the order. Delivery is free above the amount shown at the top of the site."] },
      { h: "Delivery times", p: ["Choose your preferred window: morning, afternoon or evening. The driver will call before arriving."] },
      { h: "Shipping to GCC countries", p: ["We ship to Saudi Arabia, the UAE, Kuwait, Bahrain and Oman with Aramex in 2 to 5 working days. The fee depends on the order weight and is shown before you pay. GCC orders are paid in advance by card, Apple Pay, mada, KNET or Benefit.", "Customs in the destination country may apply fees or rules to food products."] },
    ],
  },
  returns: {
    title_ar: "الاستبدال والإرجاع",
    title_en: "Returns and exchange",
    ar: [
      { p: ["يمكن استبدال أو إرجاع المنتجات غير المفتوحة وبحالتها الأصلية خلال 7 أيام من الاستلام."] },
      { h: "منتجات لا يمكن إرجاعها", p: ["لأسباب صحية لا نقبل إرجاع العسل والأعشاب ومنتجات العناية بعد فتحها، إلا إذا وصل المنتج تالفا أو مختلفا عن طلبك."] },
      { h: "كيف أطلب الاستبدال؟", p: ["تواصل معنا عبر صفحة التواصل أو واتساب مع رقم الطلب، وسنرتب الاستلام."] },
    ],
    en: [
      { p: ["Unopened items in their original condition can be exchanged or returned within 7 days of delivery."] },
      { h: "Non-returnable items", p: ["For hygiene reasons, opened honey, herbs and care products cannot be returned unless they arrived damaged or different from your order."] },
      { h: "How to request an exchange", p: ["Contact us through the contact page or WhatsApp with your order number and we will arrange pickup."] },
    ],
  },
  payments: {
    title_ar: "الدفع",
    title_en: "Payments",
    ar: [
      { p: ["داخل قطر: الدفع عند الاستلام نقدا، أو بالبطاقة عبر الموقع عند توفرها."] },
      { h: "الدفع الإلكتروني", p: ["نقبل فيزا وماستركارد وApple Pay ومدى وكي نت وبنفت عبر بوابة MyFatoorah الآمنة. لا نحتفظ ببيانات بطاقتك."] },
      { h: "طلبات دول الخليج", p: ["تدفع طلبات الخليج مسبقا قبل الشحن."] },
    ],
    en: [
      { p: ["In Qatar: cash on delivery, or card on the website when available."] },
      { h: "Online payment", p: ["We accept Visa, Mastercard, Apple Pay, mada, KNET and Benefit through the secure MyFatoorah gateway. We never store your card details."] },
      { h: "GCC orders", p: ["Orders to other GCC countries are paid in advance before shipping."] },
    ],
  },
  faq: {
    title_ar: "الأسئلة الشائعة",
    title_en: "FAQ",
    ar: [
      { h: "هل العسل طبيعي؟", p: ["نختار العسل من مناحل نعرفها، ونطلب تحاليل للدفعات قبل البيع."] },
      { h: "كيف أحفظ العسل؟", p: ["في مكان جاف بعيدا عن الشمس، بدرجة حرارة الغرفة. تبلور العسل أمر طبيعي ويمكن إعادته سائلا بحمام ماء دافئ."] },
      { h: "هل توفرون هدايا للشركات والمناسبات؟", p: ["نعم، اطلب عرض سعر من صفحة «هدايا الشركات»، أو اطلب صناديق VIP مباشرة من صفحة «هدايا VIP»."] },
      { h: "ما هي نقاط سهيل؟", p: ["إذا كان لديك حساب، تكسب نقاطا على كل طلب بعد وصوله، وتستخدمها خصما في طلباتك القادمة. تجد رصيدك في صفحة حسابك."] },
      { h: "كم يستغرق التوصيل؟", p: ["من 1 إلى 3 أيام عمل داخل قطر بعد تأكيد الطلب، ومن 2 إلى 5 أيام عمل لدول الخليج عبر أرامكس."] },
      { h: "هل تشحنون لدول الخليج؟", p: ["نعم، نشحن إلى السعودية والإمارات والكويت والبحرين وعمان. تظهر رسوم الشحن بعملتك قبل الدفع، والدفع لطلبات الخليج مسبقا بالبطاقة."] },
    ],
    en: [
      { h: "Is the honey natural?", p: ["We source from apiaries we know and request lab tests for batches before selling."] },
      { h: "How should I store honey?", p: ["Keep it dry and away from sunlight at room temperature. Crystallisation is natural; a warm water bath makes it runny again."] },
      { h: "Do you offer corporate and event gifts?", p: ["Yes, ask for a quote on the Corporate gifts page, or order VIP boxes directly from the VIP gifts page."] },
      { h: "What are Suhail points?", p: ["With an account, you earn points on every order once it is delivered and spend them as a discount on later orders. Your balance is on your account page."] },
      { h: "How long does delivery take?", p: ["1 to 3 working days within Qatar after confirmation, and 2 to 5 working days to GCC countries with Aramex."] },
      { h: "Do you ship to GCC countries?", p: ["Yes, we ship to Saudi Arabia, the UAE, Kuwait, Bahrain and Oman. Shipping is shown in your currency before you pay, and GCC orders are paid in advance by card."] },
    ],
  },
  privacy: {
    title_ar: "سياسة الخصوصية",
    title_en: "Privacy policy",
    ar: [
      { h: "ما البيانات التي نجمعها؟", p: ["الاسم ورقم الجوال والعنوان والبريد الإلكتروني عند الطلب أو إنشاء حساب أو الاشتراك في العروض، وتفاصيل الطلبات ونقاط سهيل.", "إذا كتبت رقمك أو بريدك في صفحة إتمام الطلب ولم تكمله، نحفظ محتوى السلة وبيانات التواصل لنذكرك بها مرة واحدة، ونحذفها بعد 30 يوما.", "الصور والفيديوهات التي ترفعها لشاشة صندوق VVIP أو شعار شركتك تحفظ لتجهيز طلبك فقط، وتحذف تلقائيا بعد 180 يوما."] },
      { h: "كيف نستخدمها؟", p: ["لتجهيز طلبك وتوصيله والتواصل معك بشأنه، ولإرسال العروض وجديد المواسم إذا اشتركت بها."] },
      { h: "مشاركة البيانات", p: ["لا نبيع بياناتك. نشارك العنوان ورقم الجوال مع مندوب التوصيل فقط لإتمام الطلب."] },
      { h: "حقوقك", p: ["يمكنك طلب تعديل بياناتك أو حذفها أو إلغاء الاشتراك في الرسائل في أي وقت عبر صفحة التواصل."] },
      { h: "ملفات تعريف الارتباط والإحصائيات", p: ["نستخدم ملفات ضرورية لتسجيل الدخول وحفظ اللغة، ونحفظ السلة والمفضلة على جهازك.", "قد نستخدم أدوات إحصاء وإعلان مثل Google Analytics وMeta Pixel لمعرفة عدد الزوار وتحسين المتجر والإعلانات. هذه الأدوات لا تحصل على بيانات بطاقتك أو كلمة مرورك."] },
    ],
    en: [
      { h: "What we collect", p: ["Your name, mobile number, address and email when you order, create an account or subscribe, plus your order details and Suhail points.", "If you enter your number or email at checkout but do not finish, we keep your cart and contact details to remind you once, and remove them after 30 days.", "Photos and videos you upload for a VVIP box screen, or your company logo, are kept only to prepare your order and are deleted automatically after 180 days."] },
      { h: "How we use it", p: ["To prepare, deliver and contact you about your order, and to send offers and new harvests if you subscribed."] },
      { h: "Sharing", p: ["We do not sell your data. We share your address and number only with the delivery driver to complete your order."] },
      { h: "Your rights", p: ["You can ask us to update or delete your data, or unsubscribe from messages, at any time from the contact page."] },
      { h: "Cookies and analytics", p: ["We use essential cookies for sign-in and language. Your cart and wishlist are stored on your device.", "We may use analytics and advertising tools such as Google Analytics and Meta Pixel to count visits and improve the shop and our ads. These tools never receive your card details or password."] },
    ],
  },
  terms: {
    title_ar: "الشروط والأحكام",
    title_en: "Terms and conditions",
    ar: [
      { p: ["باستخدامك موقع سهيل وطلبك منه فإنك توافق على هذه الشروط."] },
      { h: "الأسعار والتوفر", p: ["الأسعار بالريال القطري وتشمل ما يظهر في صفحة الطلب. قد تتغير الأسعار والكميات دون إشعار، ويعتمد الطلب بعد تأكيده من فريقنا."] },
      { h: "أكواد الخصم والعروض", p: ["كود الترحيب للعملاء الجدد يستخدم مرة واحدة لكل عميل. لكل عرض موسمي مدة محددة يعمل خلالها فقط، ولا يستخدم أكثر من كود في الطلب الواحد."] },
      { h: "نقاط سهيل", p: ["تضاف النقاط بعد توصيل الطلب، وتلغى إذا ألغي الطلب أو أرجع، وتعاد النقاط المستخدمة في طلب ملغي. النقاط ليست نقدا ولا تستبدل بمال، ويحق لنا تعديل البرنامج أو إيقافه مع الإعلان عن ذلك."] },
      { h: "صناديق VIP", p: ["سعر صناديق VIP وVVIP ثابت، ويحتوي كل صندوق على أربعة أنواع مختلفة من العسل بحجم 250 غ يختارها العميل حسب المتوفر. المحتوى الذي يرسله العميل لشاشة صندوق VVIP يجب أن يكون لائقا ومملوكا له، ويحق لنا رفض ما لا يناسب."] },
      { h: "المنتجات", p: ["منتجاتنا غذائية وتجميلية ولا تغني عن استشارة الطبيب. يرجى قراءة المكونات قبل الاستخدام، خاصة لمن لديه حساسية."] },
      { h: "التواصل", p: ["لأي استفسار عن هذه الشروط تواصل معنا عبر صفحة التواصل."] },
    ],
    en: [
      { p: ["By using the Suhail website and placing an order you agree to these terms."] },
      { h: "Prices and availability", p: ["Prices are in Qatari riyals as shown at checkout. Prices and stock may change without notice, and orders are final once confirmed by our team."] },
      { h: "Discount codes and offers", p: ["The welcome code for new customers can be used once per customer. Each seasonal offer works only during its dates, and one code can be used per order."] },
      { h: "Suhail points", p: ["Points are added once an order is delivered and removed if it is cancelled or returned; points spent on a cancelled order are given back. Points are not cash and cannot be exchanged for money, and we may change or end the programme with notice."] },
      { h: "VIP boxes", p: ["VIP and VVIP boxes have a set price and hold four different 250 g honeys chosen by the customer from what is in stock. Media sent for a VVIP box screen must be appropriate and owned by the customer, and we may decline anything unsuitable."] },
      { h: "Products", p: ["Our products are food and cosmetic items and are not a substitute for medical advice. Please read ingredients before use, especially if you have allergies."] },
      { h: "Contact", p: ["For any questions about these terms, reach us through the contact page."] },
    ],
  },
};

export const Route = createFileRoute("/info/$page")({
  loader: ({ params }) => {
    const page = PAGES[params.page];
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData, params, match }) => {
    if (!loaderData) return {};
    const lang = (match as { context?: { lang?: string } }).context?.lang === "en" ? "en" : "ar";
    const blocks = lang === "en" ? loaderData.en : loaderData.ar;
    const title = lang === "en" ? `${loaderData.title_en} | Suhail Honey Qatar` : `${loaderData.title_ar} | سهيل للعسل قطر`;
    const desc = blocks.flatMap((b) => b.p).join(" ").slice(0, 158);
    const scripts =
      params.page === "faq"
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: blocks
                  .filter((b) => b.h)
                  .map((b) => ({ "@type": "Question", name: b.h, acceptedAnswer: { "@type": "Answer", text: b.p.join(" ") } })),
              }),
            },
          ]
        : [];
    return { meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }], scripts };
  },
  component: InfoPage,
});

function InfoPage() {
  const page = Route.useLoaderData();
  const lang = useLang();
  const blocks = pick(lang, page.ar, page.en);
  return (
    <>
      <PageTitle title={pick(lang, page.title_ar, page.title_en)} />
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mt-10 max-w-[68ch] space-y-8">
          {blocks.map((b, i) => (
            <section key={i}>
              {b.h ? <h2 className="font-display text-2xl text-goldhi">{b.h}</h2> : null}
              {b.p.map((t, j) => (
                <p key={j} className="mt-3 text-lg leading-loose text-cream/85">{t}</p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
