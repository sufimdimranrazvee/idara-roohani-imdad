document.documentElement.classList.add("js");

// Phone menu
const toggle = document.querySelector(".menu-toggle");
const list = document.getElementById("menu-list");
toggle.addEventListener("click", () => {
  const open = list.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});

// Spiritual Services dropdown: opens on hover (wide screens) or tap/click.
const subToggle = document.querySelector(".sub-toggle");
const subList = document.getElementById("services-list");
const setSub = (open) => {
  subList.classList.toggle("open", open);
  subToggle.setAttribute("aria-expanded", String(open));
};
subToggle?.addEventListener("click", () => setSub(!subList.classList.contains("open")));
document.addEventListener("click", (event) => {
  if (subToggle && !subToggle.parentElement.contains(event.target)) setSub(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && subList?.classList.contains("open")) { setSub(false); subToggle.focus(); }
});

// Pages that do not exist yet
const toast = document.getElementById("toast");
let toastTimer;
document.querySelectorAll("[data-soon]").forEach((button) => {
  button.addEventListener("click", () => {
    toast.textContent = "This page is coming soon.";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = ""; }, 3000);
  });
});

// Newsletter sign-up (bottom of every page).
// To use Mailchimp (or a similar service): in Mailchimp go to Audience > Signup forms >
// Embedded forms, copy the address after action=" in the code it gives you, and paste it
// between the quotes below. Until then, sign-ups arrive on WhatsApp with the email in them.
const NEWSLETTER_SIGNUP_ADDRESS = "";
document.getElementById("newsletter-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.target;
  const note = form.querySelector(".newsletter-note");
  const name = form.elements.name.value.trim();
  const email = form.elements.email.value.trim();
  if (NEWSLETTER_SIGNUP_ADDRESS) {
    // Mailchimp's field names: EMAIL and FNAME. The sign-up opens in a new tab to confirm.
    const post = document.createElement("form");
    post.action = NEWSLETTER_SIGNUP_ADDRESS;
    post.method = "post";
    post.target = "_blank";
    for (const [key, value] of [["EMAIL", email], ["FNAME", name]]) {
      const field = document.createElement("input");
      field.type = "hidden";
      field.name = key;
      field.value = value;
      post.append(field);
    }
    document.body.append(post);
    post.submit();
    post.remove();
    note.textContent = "Thank you! Please check your email to confirm.";
  } else {
    const text = `Assalamu Alaikum. Please add me to the newsletter.\n\nName: ${name || "-"}\nEmail: ${email}`;
    window.open(`https://wa.me/919883021668?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    note.textContent = "WhatsApp has opened with your details. Press send there to join.";
  }
  form.reset();
});

// Contact page: hand the typed message to WhatsApp, where the visitor presses send.
document.getElementById("contact-form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const { name, message } = Object.fromEntries(new FormData(event.target));
  const text = encodeURIComponent(`Name: ${name.trim()}\n\n${message.trim()}`);
  window.open(`https://wa.me/919883021668?text=${text}`, "_blank", "noopener");
});

// Articles, events and courses come from content.js, which the dashboard writes.
// Sections with nothing in them keep their empty boxes.
const content = { articles: [], events: [], videos: [], courses: [], magazines: [], taweez: [], faqs: [], ...window.SITE_CONTENT };

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const paragraphs = (text) =>
  (text || "").split(/\n\s*\n/).filter((part) => part.trim()).map((part) => make("p", "", part.trim()));

function whenAndWhere(item) {
  const parts = [];
  if (item.date) parts.push(new Date(`${item.date}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }));
  if (item.time) parts.push(new Date(`2000-01-01T${item.time}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
  if (item.place) parts.push(item.place);
  return parts.join(", ");
}

function picture(item) {
  const image = make("img");
  image.src = item.image;
  image.alt = "";
  image.loading = "lazy";
  return image;
}

function read(item, extra) {
  const dialog = make("dialog", "reader");
  const title = make("h2", "", item.title);
  title.id = "reader-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const closeButton = make("button", "pill", "Close");
  closeButton.type = "button";
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => dialog.remove());
  const box = make("div", "reader-box");
  box.append(title, make("p", "entry-date", whenAndWhere(item)), ...paragraphs(item.summary));
  if (item.image) box.append(picture(item));
  box.append(...paragraphs(item.body));
  if (extra) box.append(extra);
  box.append(closeButton);
  dialog.append(box);
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
}

function heading(item, opens) {
  const title = make("h3");
  if (opens) {
    const button = make("button", "entry-open", item.title);
    button.type = "button";
    button.addEventListener("click", () => read(item));
    title.append(button);
  } else {
    title.textContent = item.title;
  }
  return title;
}

function articleCard(item) {
  const card = make("article", "entry");
  const text = make("div");
  text.append(heading(item, true), make("p", "entry-date", whenAndWhere(item)));
  card.append(item.image ? picture(item) : make("div", "entry-blank"), text);
  return card;
}

function eventLine(item) {
  const line = make("article", "entry");
  line.append(heading(item, item.body || item.image), make("p", "entry-date", whenAndWhere(item)));
  return line;
}

function fill(sectionId, items, draw, count) {
  const section = document.getElementById(sectionId);
  if (!section || !items.length) return;
  const box = section.querySelector(".board-items");
  box.replaceChildren(...items.slice(0, count).map(draw));
  if (items.length > count) {
    const more = make("button", "pill", "Show all");
    more.type = "button";
    more.addEventListener("click", () => box.replaceChildren(...items.map(draw)));
    box.append(more);
  }
}
const todayText = new Date().toLocaleDateString("en-CA");
fill("articles", [...content.articles].reverse().sort((a, b) => b.date.localeCompare(a.date)), articleCard, 4);
fill("events", content.events.filter((item) => item.date >= todayText)
  .sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`)), eventLine, 3);

const courseGrid = document.getElementById("courses");
if (courseGrid && content.courses.length) {
  courseGrid.replaceChildren(...content.courses.map((item) => {
    const card = make("article", "course");
    if (item.image) card.append(picture(item));
    const text = make("div");
    text.append(make("h3", "", item.title), ...paragraphs(item.body));
    card.append(text);
    return card;
  }));
}

// FAQ page: each question opens to show its answer, in the order set in the dashboard.
const faqBox = document.getElementById("faq");
if (faqBox && content.faqs.length) {
  faqBox.replaceChildren(...content.faqs.map((item) => {
    const entry = make("details", "faq-item");
    const question = make("summary");
    const words = make("span", "", item.title);
    words.dir = "auto"; // keeps English punctuation in place inside the right-to-left page
    question.append(words);
    const answer = make("div", "faq-answer");
    answer.dir = "auto";
    answer.append(...paragraphs(item.body));
    entry.append(question, answer);
    return entry;
  }));
}

// Spiritual Services: every course in the dashboard (Courses tab) is its own subpage at
// course.html?c=<slug>. The Spiritual Services menu, the home page buttons and the course
// page are all built from that list, so a new course shows up everywhere by itself.
const courseList = content.courses.filter((item) => item.slug);
const courseHref = (item) => `course.html?c=${encodeURIComponent(item.slug)}`;
const COURSE_ICONS = {
  saffron: "M16 16c-2-5-1-9 0-12 1 3 2 7 0 12zM16 16c-5-1-8-4-9-7 3 0 7 2 9 7zM16 16c5-1 8-4 9-7-3 0-7 2-9 7zM16 16v12M10 28h12",
  tawizat: "M8 4h11l5 5v19H8zM19 4v5h5M12 14h8M12 18h8M12 22h5",
  analytical: "M16 8c-3-2-7-3-12-3v20c5 0 9 1 12 3 3-2 7-3 12-3V5c-5 0-9 1-12 3zM16 8v20",
};
const COURSE_ICON_OTHER = "M16 4l3.5 7.5L28 13l-6 6 1.5 8.5L16 23.5 8.5 27.5 10 19l-6-6 8.5-1.5z";

if (courseList.length) {
  document.getElementById("services-list")?.replaceChildren(...courseList.map((item) => {
    const link = make("a", "", item.title);
    link.href = courseHref(item);
    const li = make("li");
    li.append(link);
    return li;
  }));
  document.querySelector(".topics")?.replaceChildren(...courseList.map((item) => {
    const link = make("a");
    link.href = courseHref(item);
    link.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${COURSE_ICONS[item.slug] || COURSE_ICON_OTHER}"/></svg>`);
    link.append(make("strong", "", item.title));
    const li = make("li");
    li.append(link);
    return li;
  }));
}

const courseBox = document.getElementById("course");
// Fills the course page for one course. The phone preview file also calls this.
function showCourse(key) {
  const item = courseList.find((course) => course.slug === key);
  document.querySelectorAll(".submenu a").forEach((link) => link.removeAttribute("aria-current"));
  if (item) {
    document.getElementById("course-title").textContent = item.title;
    document.title = `${item.title} - Idara Roohani Imdad`;
    document.querySelector(`.submenu a[href="${courseHref(item)}"]`)?.setAttribute("aria-current", "page");
    const page = make("article", "panel course-entry");
    if (item.summary) page.append(make("p", "course-lead", item.summary));
    if (item.image) page.append(picture(item));
    page.append(...paragraphs(item.body));
    if (!item.summary && !item.image && !item.body) page.append(make("p", "", "Details about this course will be added soon."));
    courseBox.replaceChildren(page);
  } else {
    // No such course (or none chosen): offer the list of courses instead.
    document.getElementById("course-title").textContent = "Spiritual Services";
    if (!courseList.length) return;
    const list = make("ul", "course-choices");
    list.append(...courseList.map((course) => {
      const link = make("a", "pill", course.title);
      link.href = courseHref(course);
      const li = make("li");
      li.append(link);
      return li;
    }));
    courseBox.replaceChildren(list);
  }
}
if (courseBox) showCourse(new URLSearchParams(location.search).get("c"));

// Al-Aufaaq: magazine issues, newest first. Each can show its preview pages one at a time.
function issueMonth(month) {
  return month ? new Date(`${month}-01T00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";
}

function previewPages(item) {
  const pages = item.pages || [];
  let at = 0;
  const dialog = make("dialog", "viewer");
  const title = make("h2", "", item.title);
  title.id = "viewer-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const image = make("img");
  const count = make("p", "viewer-count");
  count.setAttribute("aria-live", "polite");
  const button = (text, label) => {
    const node = make("button", "pill", text);
    node.type = "button";
    node.dir = "ltr"; // stops the right-to-left page from mirroring the arrows
    if (label) node.setAttribute("aria-label", label);
    return node;
  };
  // Arrows point the reading way of the book: right to left.
  const next = button("‹ Next", "Next page");
  const back = button("Previous ›", "Previous page");
  const closeButton = button("Close");
  const show = (index) => {
    at = Math.max(0, Math.min(pages.length - 1, index));
    image.src = pages[at];
    image.alt = `${item.title}, preview page ${at + 1}`;
    count.textContent = `Page ${at + 1} of ${pages.length}`;
    back.disabled = at === 0;
    next.disabled = at === pages.length - 1;
  };
  next.addEventListener("click", () => show(at + 1));
  back.addEventListener("click", () => show(at - 1));
  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(at + 1);
    if (event.key === "ArrowRight") show(at - 1);
  });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => dialog.remove());
  const controls = make("div", "viewer-controls");
  controls.append(back, count, next);
  const box = make("div", "viewer-box");
  box.append(title, image, controls, closeButton);
  dialog.append(box);
  document.body.append(dialog);
  show(0);
  dialog.showModal();
}

// The green button along the bottom of a card: opens WhatsApp with the message already written.
function buyButton(item, what) {
  const buy = make("a", "magazine-buy");
  buy.dir = "ltr"; // keeps "Buy on WhatsApp" in order inside the right-to-left page
  const words = make("span", "", "Buy");
  words.append(make("span", "buy-where", " on WhatsApp"));
  buy.append(words);
  buy.setAttribute("aria-label", `Buy ${item.title} on WhatsApp`);
  buy.href = `https://wa.me/919883021668?text=${encodeURIComponent(`Assalamu Alaikum. I would like to buy the ${what}: ${item.title}`)}`;
  buy.target = "_blank";
  buy.rel = "noopener";
  buy.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="line" d="M3 21l1.5-5A9 9 0 1 1 8 19.6z"/><path d="M8.5 7.5c.3-.6 1-.6 1.3 0l.8 1.6c.1.3 0 .6-.2.9l-.6.7c.7 1.4 1.8 2.5 3.2 3.2l.7-.6c.3-.2.6-.3.9-.2l1.6.8c.6.3.6 1 0 1.3-3.4 2.2-9.9-4.2-7.7-7.7z"/></svg>');
  return buy;
}

// Taweez: same card as a magazine. The picture opens the full description.
function taweezCard(item) {
  const card = make("article", "magazine taweez-card");
  const cover = make("button", "magazine-cover");
  cover.type = "button";
  cover.setAttribute("aria-label", `Read more about ${item.title}`);
  if (item.image) cover.append(picture(item));
  cover.append(make("span", "magazine-peek", "Read more"));
  cover.addEventListener("click", () => read(item, buyButton(item, "taweez")));
  const text = make("div", "magazine-text");
  text.append(make("h2", "", item.title), ...paragraphs(item.body).slice(0, 1));
  card.append(cover, text, buyButton(item, "taweez"));
  return card;
}

const taweezList = document.getElementById("taweez");
if (taweezList && content.taweez.length) taweezList.replaceChildren(...content.taweez.map(taweezCard));

function issueCard(item) {
  const card = make("article", "magazine");
  // With preview pages, the whole cover is the button that opens them.
  const hasPages = Boolean(item.pages?.length);
  const cover = make(hasPages ? "button" : "div", "magazine-cover");
  if (item.image) cover.append(picture(item));
  if (hasPages) {
    cover.type = "button";
    cover.setAttribute("aria-label", `Preview ${item.pages.length} pages of ${item.title}`);
    cover.append(make("span", "magazine-peek", "Preview"));
    cover.addEventListener("click", () => previewPages(item));
  }
  const text = make("div", "magazine-text");
  text.append(make("h2", "", item.title), make("p", "entry-date", issueMonth(item.date)), ...paragraphs(item.summary));
  card.append(cover, text, buyButton(item, "magazine"));
  return card;
}

const magazineList = document.getElementById("magazines");
if (magazineList && content.magazines.length) {
  magazineList.replaceChildren(...[...content.magazines]
    .sort((a, b) => (b.date || "").localeCompare(a.date || "")).map(issueCard));
}

// Daily Videos. YouTube's player needs a real web address, so when the file is opened
// straight from a folder or phone the thumbnail opens YouTube instead.
function playHere(event, thumb, item) {
  if (!location.protocol.startsWith("http") || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const player = document.createElement("iframe");
  player.src = `https://www.youtube-nocookie.com/embed/${item.video}?autoplay=1&rel=0&playsinline=1`;
  player.title = item.title;
  player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  player.referrerPolicy = "strict-origin-when-cross-origin";
  const box = make("div", "frame video-thumb");
  box.append(player);
  thumb.replaceWith(box);
  player.focus();
}

function youtubeLink(item, className, text) {
  const link = make("a", className, text);
  link.href = `https://www.youtube.com/watch?v=${item.video}`;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function videoRow(item) {
  const text = make("div", "video-text");
  text.append(make("h3", "", item.title), ...paragraphs(item.body), youtubeLink(item, "pill", "Watch Video"));

  const image = make("img");
  image.alt = "";
  // Some videos have no large thumbnail; YouTube then sends a tiny grey one.
  image.addEventListener("load", () => {
    if (image.naturalWidth <= 120 && !image.src.includes("hqdefault")) image.src = `https://i.ytimg.com/vi/${item.video}/hqdefault.jpg`;
  });
  image.src = `https://i.ytimg.com/vi/${item.video}/maxresdefault.jpg`;

  const thumb = youtubeLink(item, "frame video-thumb");
  thumb.setAttribute("aria-label", `Play video: ${item.title}`);
  thumb.append(image);
  thumb.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M26 20v24l20-12z"/></svg>');
  thumb.addEventListener("click", (event) => playHere(event, thumb, item));

  const row = make("div", "video");
  row.append(text, thumb);
  return row;
}

const videoList = document.getElementById("videos");
const videos = [...content.videos].reverse().filter((item) => /^[\w-]{11}$/.test(item.video))
  .sort((a, b) => b.date.localeCompare(a.date));
if (videoList && videos.length) {
  videoList.replaceChildren(videoRow(videos[0]));
  if (videos.length > 1) {
    const more = make("button", "pill", "Show all videos");
    more.type = "button";
    more.addEventListener("click", () => {
      more.remove();
      videoList.append(...videos.slice(1).map(videoRow));
    });
    videoList.append(more);
  }
}