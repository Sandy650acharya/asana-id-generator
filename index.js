
import express from "express";
import fetch from "node-fetch";
import fs from "fs";

const app = express();
app.use(express.json());

// ===== CONFIG =====
const ASANA_TOKEN = "Bearer 2/1211435521979666/1211551184939394:551be4f54cb7cb74d962196269122026";
const CUSTOM_FIELD_ID = "1211551188100379";
const CREATED_AT_FIELD_ID = "1211435552698904";
const PORT = process.env.PORT || 3000;

const COUNTER_FILE = "counter.json";

// Load or initialize counter data
let counterData = {};
if (fs.existsSync(COUNTER_FILE)) {
  counterData = JSON.parse(fs.readFileSync(COUNTER_FILE, "utf8"));
}

// Save counter
function saveCounter() {
  fs.writeFileSync(COUNTER_FILE, JSON.stringify(counterData, null, 2));
}

// Helper to format date and generate unique ID
function generateUniqueId(dateStr) {
  const formattedDate = dateStr.replace(/-/g, ""); // YYYYMMDD
  if (!counterData[formattedDate]) counterData[formattedDate] = 1;
  else counterData[formattedDate] += 1;
  saveCounter();
  const count = String(counterData[formattedDate]).padStart(3, "0");
  return `${formattedDate}-${count}`;
}

app.post("/asana-hook", async (req, res) => {
  try {
    const taskGid = req.body.taskGid;
    const customFields = req.body.custom_fields;

    if (!taskGid) return res.status(400).send("Missing task GID");
    if (!customFields || !customFields[CREATED_AT_FIELD_ID])
      return res.status(400).send("Created At field missing");

    const createdAtValue = customFields[CREATED_AT_FIELD_ID]; 

    const uniqueId = generateUniqueId(createdAtValue);

    // Update Task ID custom field
    await fetch(`https://app.asana.com/api/1.0/tasks/${taskGid}`, {
      method: "PUT",
      headers: {
        Authorization: ASANA_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        data: {
          custom_fields: {
            [CUSTOM_FIELD_ID]: uniqueId,
          },
        },
      }),
    });

    console.log(`✅ Task ${taskGid} updated with Unique ID: ${uniqueId}`);
    res.status(200).send({ success: true, uniqueId });
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).send({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
