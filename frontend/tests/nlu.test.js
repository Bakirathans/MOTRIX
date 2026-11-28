const assert = require("assert");
const nlu = require("../js/nlu.js");

const refDate = new Date(2026, 10, 27); // 2026-11-27

let passed = 0;
function test(name, fn) {
    fn();
    passed += 1;
    console.log("PASS:", name);
}

test("CREATE_JOB Tanglish utterance extracts customer, vehicle, repair, advance, tomorrow, unknown total", () => {
    const res = nlu.parseCommand("Kumar oda bike repair-ku vandhirukku, 500 advance, nalaikku pickup.", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "Kumar");
    assert.strictEqual(res.fields.vehicleDetails, "Bike");
    assert.strictEqual(res.fields.repairDescription, "Bike repair");
    assert.strictEqual(res.fields.advanceAmount, 500);
    assert.strictEqual(res.fields.totalAmount, null);
    assert.strictEqual(res.fields.pickupDate, "2026-11-28");
    assert.deepStrictEqual(res.fields.uncertainFields, []);
});

test("CREATE_JOB defaults advance to 0 when unstated and preserves total if stated", () => {
    const res = nlu.parseCommand("Suresh's Honda Activa came for engine service, total 1500, today pickup.", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "Suresh");
    assert.strictEqual(res.fields.vehicleDetails, "Honda Activa");
    assert.strictEqual(res.fields.repairDescription, "Engine service");
    assert.strictEqual(res.fields.advanceAmount, 0);
    assert.strictEqual(res.fields.totalAmount, 1500);
    assert.strictEqual(res.fields.pickupDate, "2026-11-27");
});

test("CREATE_JOB flags missing customer name and ambiguous date", () => {
    const res = nlu.parseCommand("Bike came for brake repair, pickup next week", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "");
    assert.strictEqual(res.fields.pickupDate, null);
    assert.ok(res.fields.uncertainFields.includes("customerName"));
    assert.ok(res.fields.uncertainFields.includes("pickupDate"));
});

test("CREATE_JOB flags advance exceeding total", () => {
    const res = nlu.parseCommand("Ravi oda bike service, total 500, advance 800", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.ok(res.fields.uncertainFields.includes("advanceAmount"));
});

test("CHECK_JOB_STATUS detects Tanglish status query", () => {
    const res = nlu.parseCommand("Kumar oda bike status enna?", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CHECK_JOB_STATUS);
    assert.strictEqual(res.fields.customerName, "Kumar");
});

test("CHECK_PENDING_PAYMENTS detects Tanglish and English balance queries", () => {
    assert.strictEqual(nlu.detectIntent("Yaaru balance kudukkanum?"), nlu.INTENTS.CHECK_PENDING_PAYMENTS);
    assert.strictEqual(nlu.detectIntent("Show pending payments"), nlu.INTENTS.CHECK_PENDING_PAYMENTS);
});

test("CHECK_TODAY_PENDING_WORK detects Tanglish and English today pending queries", () => {
    assert.strictEqual(nlu.detectIntent("Innaikku enna work pending?"), nlu.INTENTS.CHECK_TODAY_PENDING_WORK);
    assert.strictEqual(nlu.detectIntent("What is today's pending work?"), nlu.INTENTS.CHECK_TODAY_PENDING_WORK);
});

test("UPDATE_JOB_STATUS detects Tanglish completion and English in-progress", () => {
    const comp = nlu.parseCommand("Andha bike repair complete aayiduchu.", refDate);
    assert.strictEqual(comp.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(comp.fields.proposedStatus, "COMPLETED");

    const prog = nlu.parseCommand("Mark Kumar's bike in progress", refDate);
    assert.strictEqual(prog.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(prog.fields.customerName, "Kumar");
    assert.strictEqual(prog.fields.proposedStatus, "IN_PROGRESS");
});

test("SEARCH_JOB detects search command and customer name", () => {
    const res = nlu.parseCommand("Search Kumar", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.SEARCH_JOB);
    assert.strictEqual(res.fields.customerName, "Kumar");
});

test("UNKNOWN intent for empty or unsupported command", () => {
    assert.strictEqual(nlu.detectIntent(""), nlu.INTENTS.UNKNOWN);
    assert.strictEqual(nlu.detectIntent("Play some music"), nlu.INTENTS.UNKNOWN);
});

test("CREATE_JOB English sentence with '1k in advance' and '1.5k total'", () => {
    const res = nlu.parseCommand("Kumar came for bike repair, 1k in advance, 1.5k total, tomorrow pickup", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "Kumar");
    assert.strictEqual(res.fields.repairDescription, "Bike repair");
    assert.strictEqual(res.fields.advanceAmount, 1000);
    assert.strictEqual(res.fields.totalAmount, 1500);
    assert.strictEqual(res.fields.pickupDate, "2026-11-28");
});

test("CREATE_JOB Tamil script utterance extracts name, repair, advance, tomorrow", () => {
    const res = nlu.parseCommand("குமார் பைக் சர்வீஸ் வந்திருக்கு, 500 அட்வான்ஸ், நாளைக்கு டெலிவரி", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "குமார்");
    assert.strictEqual(res.fields.vehicleDetails, "Bike");
    assert.strictEqual(res.fields.repairDescription, "Bike service");
    assert.strictEqual(res.fields.advanceAmount, 500);
    assert.strictEqual(res.fields.pickupDate, "2026-11-28");
});

test("Tamil script queries for balance, today work, and completion", () => {
    assert.strictEqual(nlu.detectIntent("யார் பேலன்ஸ் கொடுக்கணும்?"), nlu.INTENTS.CHECK_PENDING_PAYMENTS);
    assert.strictEqual(nlu.detectIntent("இன்னைக்கு என்ன வேலை பெண்டிங்?"), nlu.INTENTS.CHECK_TODAY_PENDING_WORK);
    assert.strictEqual(nlu.detectIntent("குமார் பைக் ஸ்டேட்டஸ் என்ன?"), nlu.INTENTS.CHECK_JOB_STATUS);
    assert.strictEqual(nlu.detectIntent("பைக் ரிப்பேர் முடிஞ்சது"), nlu.INTENTS.UPDATE_JOB_STATUS);
});

test("CREATE_JOB mixed English-Tamil utterance with RAJA and டோட்டல் அமௌன்ட் 4500", () => {
    const res = nlu.parseCommand("RAJA இன்னைக்கு அவனோட பைக் பஞ்சர் ஆயிடுச்சுன்னு கடைக்கு NETHU வந்தோம் 500 அட்வான்ஸ் கொடுத்தா டோட்டல் அமௌன்ட் 4500", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "Raja");
    assert.strictEqual(res.fields.vehicleDetails, "Bike");
    assert.strictEqual(res.fields.repairDescription, "Puncture repair");
    assert.strictEqual(res.fields.advanceAmount, 500);
    assert.strictEqual(res.fields.totalAmount, 4500);
    assert.strictEqual(res.fields.pickupDate, "2026-11-27");
});

test("UPDATE_JOB_STATUS supports 'delivered' in English and Tamil", () => {
    const en1 = nlu.parseCommand("Raja bike delivered", refDate);
    assert.strictEqual(en1.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(en1.fields.customerName, "Raja");
    assert.strictEqual(en1.fields.proposedStatus, "COMPLETED");

    const en2 = nlu.parseCommand("Mark Kumar's bike delivered", refDate);
    assert.strictEqual(en2.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(en2.fields.customerName, "Kumar");
    assert.strictEqual(en2.fields.proposedStatus, "COMPLETED");

    const ta = nlu.parseCommand("ராஜா பைக் டெலிவரி ஆயிடுச்சு", refDate);
    assert.strictEqual(ta.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(ta.fields.customerName, "ராஜா");
    assert.strictEqual(ta.fields.proposedStatus, "COMPLETED");
});

test("CREATE_JOB natural English sentence with punctured, 'was 4000', and '500 in advance'", () => {
    const res = nlu.parseCommand("kumar car tire has been punctured due to Nail he came to my shop and said that he paid me 500 in advance; the total amount was 4000", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.CREATE_JOB);
    assert.strictEqual(res.fields.customerName, "Kumar");
    assert.strictEqual(res.fields.vehicleDetails, "Car");
    assert.strictEqual(res.fields.repairDescription, "Puncture repair");
    assert.strictEqual(res.fields.advanceAmount, 500);
    assert.strictEqual(res.fields.totalAmount, 4000);
});

test("CHECK_JOB_STATUS supports 'Kumar status', 'Check Kumar status', 'Status of Kumar' and detectLanguage", () => {
    const s1 = nlu.parseCommand("Kumar status", refDate);
    assert.strictEqual(s1.intent, nlu.INTENTS.CHECK_JOB_STATUS);
    assert.strictEqual(s1.fields.customerName, "Kumar");

    const s2 = nlu.parseCommand("Check Raja status", refDate);
    assert.strictEqual(s2.intent, nlu.INTENTS.CHECK_JOB_STATUS);
    assert.strictEqual(s2.fields.customerName, "Raja");

    const s3 = nlu.parseCommand("What is the status of Suresh?", refDate);
    assert.strictEqual(s3.intent, nlu.INTENTS.CHECK_JOB_STATUS);
    assert.strictEqual(s3.fields.customerName, "Suresh");

    assert.strictEqual(nlu.detectLanguage("Kumar status"), "en-IN");
    assert.strictEqual(nlu.detectLanguage("ராஜா பைக் டெலிவரி"), "ta-IN");
});

test("UPDATE_JOB_STATUS handles '<Name> paid his payment and his bike is delivered'", () => {
    const res = nlu.parseCommand("Kumar paid his payment and his bike is delivered", refDate);
    assert.strictEqual(res.intent, nlu.INTENTS.UPDATE_JOB_STATUS);
    assert.strictEqual(res.fields.customerName, "Kumar");
    assert.strictEqual(res.fields.proposedStatus, "COMPLETED");
    assert.strictEqual(res.fields.settlePayment, true);
});

test("transliterateTamilToLatin maps Tamil names to Latin equivalents", () => {
    assert.strictEqual(nlu.transliterateTamilToLatin("குமார்"), "kumar");
    assert.strictEqual(nlu.transliterateTamilToLatin("ராஜா"), "raja");
    assert.strictEqual(nlu.transliterateTamilToLatin("முருகன்"), "murugan");
});

console.log(`\nAll ${passed} NLU unit tests passed.`);
