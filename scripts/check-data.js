const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, "data", file), "utf8"));

const areas = readJson("areas.json");
const seasons = readJson("seasons.json");
const situations = readJson("situations.json");
const months = readJson("months.json");
const healthItems = readJson("health.json");
const sources = readJson("sources.json");
const talks = readJson("talks.json");
const beginner = readJson("beginner.json");
const review = readJson("review.json");
const coverage = readJson("coverage.json");
const sourceIds = new Set(sources.map((source) => source.id));

const errors = [];

function fail(message) {
  errors.push(message);
}

function requireText(item, field, label) {
  if (typeof item[field] !== "string" || item[field].trim().length < 3) {
    fail(`${label} is missing text field "${field}"`);
  }
}

function requireArray(item, field, min, label) {
  if (!Array.isArray(item[field]) || item[field].length < min) {
    fail(`${label} needs at least ${min} items in "${field}"`);
  }
}

function requireUnique(items, field, label) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item[field])) fail(`${label} has duplicate ${field}: ${item[field]}`);
    seen.add(item[field]);
  }
}

requireUnique(areas, "id", "areas");

const topics = [];
for (const area of areas) {
  const label = `area ${area.id}`;
  requireText(area, "id", label);
  requireText(area, "title", label);
  requireText(area, "summary", label);
  requireText(area, "why", label);
  requireArray(area, "topics", 6, label);
  for (const topic of area.topics || []) {
    topics.push({ ...topic, areaId: area.id });
    requireText(topic, "id", `${label} topic`);
    requireText(topic, "title", `${label} topic ${topic.id}`);
    requireText(topic, "summary", `${label} topic ${topic.id}`);
    if (topic.sourceRefs) {
      requireArray(topic, "sourceRefs", 1, `${label} topic ${topic.id}`);
      for (const sourceId of topic.sourceRefs) {
        if (!sourceIds.has(sourceId)) fail(`${label} topic ${topic.id} links to missing source: ${sourceId}`);
      }
    }
  }
}

requireUnique(topics, "id", "topics");
const topicIds = new Set(topics.map((topic) => topic.id));
const monthIds = new Set(months.map((month) => month.id));
const situationIds = new Set(situations.map((situation) => situation.id));

function requireTopicLinks(ids, label) {
  requireArray({ topics: ids }, "topics", 1, label);
  for (const id of ids || []) {
    if (!topicIds.has(id)) fail(`${label} links to missing topic: ${id}`);
  }
}

function requireInternalLinks(links, label) {
  requireArray({ links }, "links", 1, label);
  for (const href of links || []) {
    if (typeof href !== "string" || !href.startsWith("/")) fail(`${label} has non-internal link: ${href}`);
  }
}

if (topics.length < 60) fail(`expected at least 60 topics, got ${topics.length}`);
if (months.length !== 12) fail(`expected 12 months, got ${months.length}`);
if (healthItems.length < 6) fail(`expected at least 6 health items, got ${healthItems.length}`);
if (talks.length < 1) fail("expected at least 1 talk");
requireText(beginner, "title", "beginner");
requireText(beginner, "summary", "beginner");
requireArray(beginner, "principles", 3, "beginner");
requireArray(beginner, "monthAdvice", 12, "beginner");
requireArray(beginner, "situationAdvice", 4, "beginner");

for (const season of seasons) {
  const label = `season ${season.id}`;
  requireText(season, "title", label);
  requireText(season, "summary", label);
  requireArray(season, "checklist", 3, label);
  requireArray(season, "risks", 2, label);
  requireTopicLinks(season.topics, label);
}

for (const month of months) {
  const label = `month ${month.id}`;
  requireText(month, "title", label);
  requireText(month, "summary", label);
  requireArray(month, "checklist", 3, label);
  requireArray(month, "dont", 2, label);
  requireArray(month, "risks", 2, label);
  requireTopicLinks(month.topics, label);
}

for (const situation of situations) {
  const label = `situation ${situation.id}`;
  requireText(situation, "title", label);
  requireText(situation, "summary", label);
  requireArray(situation, "steps", 3, label);
  requireArray(situation, "ask", 2, label);
  requireText(situation, "warning", label);
  requireTopicLinks(situation.topics, label);
}

for (const advice of beginner.monthAdvice) {
  const label = `beginner month ${advice.monthId}`;
  requireText(advice, "monthId", label);
  if (!monthIds.has(advice.monthId)) fail(`${label} links to missing month`);
  requireText(advice, "priority", label);
  requireText(advice, "firstStep", label);
  requireText(advice, "callHelp", label);
  requireArray(advice, "situationIds", 1, label);
  for (const situationId of advice.situationIds || []) {
    if (!situationIds.has(situationId)) fail(`${label} links to missing situation: ${situationId}`);
  }
}

for (const advice of beginner.situationAdvice) {
  const label = `beginner situation ${advice.situationId}`;
  requireText(advice, "situationId", label);
  if (!situationIds.has(advice.situationId)) fail(`${label} links to missing situation`);
  requireText(advice, "when", label);
  requireText(advice, "firstStep", label);
}

for (const item of healthItems) {
  const label = `health ${item.id}`;
  requireText(item, "title", label);
  requireText(item, "summary", label);
  requireArray(item, "signals", 3, label);
  requireArray(item, "do", 3, label);
  requireText(item, "call", label);
  requireTopicLinks(item.topics, label);
}

for (const talk of talks) {
  const label = `talk ${talk.id}`;
  requireText(talk, "id", label);
  requireText(talk, "title", label);
  requireText(talk, "audience", label);
  requireText(talk, "duration", label);
  requireText(talk, "summary", label);
  requireText(talk, "goal", label);
  requireText(talk, "opening", label);
  requireArray(talk, "props", 3, label);
  requireArray(talk, "outline", 4, label);
  requireArray(talk, "ageSections", 3, label);
  requireTopicLinks(talk.relatedTopics, label);
  if (!talk.noTechChecklist) fail(`${label} needs noTechChecklist`);
  else {
    requireText(talk.noTechChecklist, "title", `${label} noTechChecklist`);
    requireArray(talk.noTechChecklist, "before", 3, `${label} noTechChecklist`);
    requireArray(talk.noTechChecklist, "during", 3, `${label} noTechChecklist`);
    requireArray(talk.noTechChecklist, "ifStuck", 3, `${label} noTechChecklist`);
    requireText(talk.noTechChecklist, "closing", `${label} noTechChecklist`);
  }
  if (!talk.handout) fail(`${label} needs handout`);
  else {
    requireText(talk.handout, "title", `${label} handout`);
    requireText(talk.handout, "coreMessage", `${label} handout`);
    requireArray(talk.handout, "firstMinute", 2, `${label} handout`);
    requireArray(talk.handout, "pocketOutline", 4, `${label} handout`);
    requireArray(talk.handout, "questions", 3, `${label} handout`);
    requireArray(talk.handout, "emergency", 3, `${label} handout`);
    requireText(talk.handout, "closing", `${label} handout`);
  }
  if (!talk.worksheet) fail(`${label} needs worksheet`);
  else {
    requireText(talk.worksheet, "title", `${label} worksheet`);
    requireText(talk.worksheet, "intro", `${label} worksheet`);
    requireArray(talk.worksheet, "quiz", 4, `${label} worksheet`);
    requireArray(talk.worksheet, "matching", 4, `${label} worksheet`);
    requireText(talk.worksheet, "drawPrompt", `${label} worksheet`);
    requireText(talk.worksheet, "safetyRule", `${label} worksheet`);
    requireText(talk.worksheet, "pledge", `${label} worksheet`);
  }
  requireArray(talk, "cards", 6, label);
  requireArray(talk, "durationPlans", 3, label);
  for (const [index, part] of (talk.outline || []).entries()) {
    requireText(part, "title", `${label} outline ${index}`);
    requireText(part, "minutes", `${label} outline ${index}`);
    requireArray(part, "points", 2, `${label} outline ${index}`);
    requireText(part, "activity", `${label} outline ${index}`);
  }
  for (const [index, section] of (talk.ageSections || []).entries()) {
    requireText(section, "age", `${label} age section ${index}`);
    requireText(section, "focus", `${label} age section ${index}`);
    requireArray(section, "keep", 2, `${label} age section ${index}`);
    requireArray(section, "avoid", 2, `${label} age section ${index}`);
  }
  for (const [index, card] of (talk.cards || []).entries()) {
    requireText(card, "title", `${label} card ${index}`);
    requireText(card, "role", `${label} card ${index}`);
    requireText(card, "prompt", `${label} card ${index}`);
  }
  for (const [index, plan] of (talk.durationPlans || []).entries()) {
    requireText(plan, "label", `${label} duration plan ${index}`);
    requireText(plan, "useWhen", `${label} duration plan ${index}`);
    requireArray(plan, "flow", 3, `${label} duration plan ${index}`);
    requireArray(plan, "mustSay", 2, `${label} duration plan ${index}`);
  }
}

requireText(review, "title", "review");
requireText(review, "summary", "review");
requireArray(review, "items", 1, "review");
for (const [index, item] of review.items.entries()) {
  const label = `review item ${index}`;
  requireText(item, "area", label);
  requireText(item, "risk", label);
  requireText(item, "check", label);
  requireText(item, "priority", label);
  requireInternalLinks(item.links, label);
}

requireText(coverage, "title", "coverage");
requireText(coverage, "summary", "coverage");
requireArray(coverage, "statuses", 4, "coverage");
requireArray(coverage, "modules", 4, "coverage");
const coverageStatuses = new Set(coverage.statuses);
for (const module of coverage.modules) {
  const label = `coverage ${module.id}`;
  requireText(module, "id", label);
  requireText(module, "title", label);
  requireText(module, "status", label);
  requireText(module, "note", label);
  if (!coverageStatuses.has(module.status)) fail(`${label} uses unknown status: ${module.status}`);
  requireTopicLinks(module.topicIds, label);
}

for (const source of sources) {
  requireText(source, "id", "source");
  requireText(source, "title", "source");
  requireText(source, "url", `source ${source.title}`);
  requireText(source, "note", `source ${source.title}`);
}

if (errors.length) {
  console.error(`Data check failed: ${errors.length} issue(s)`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Data check passed: ${areas.length} areas, ${topics.length} topics, ${months.length} months, ${healthItems.length} health items, ${talks.length} talks, ${beginner.monthAdvice.length} beginner months, ${review.items.length} review items, ${coverage.modules.length} coverage modules.`);
