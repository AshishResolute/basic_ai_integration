import Groq from "groq-sdk";
import express from "express";
import dotenv from "dotenv";
import joi from "joi";
dotenv.config();

const app = express();

const groq = new Groq({ apiKey: process.env.API_KEY });

const PORT = process.env.SERVER_PORT || 3000;

app.use(express.json());

const userQuerySchema = joi.object({
  query: joi.string().trim().required().messages({
    "string.empty": `Query cannot be empty`,
    "string.required": `Input Query is required`,
  }),
  sessionId: joi.number().positive().required().messages({
    "number.positive": `Id cannot be negative`,
    "number.required": `Id cannot be empty!`,
  }),
});

let session = {};

app.post("/query", async (req, res) => {
  try {
    let { error, value } = userQuerySchema.validate(req.body);
    if (error) {
      const err = new Error(error.message);
      err.status = 400;
      throw err;
    }

    if (session[value.sessionId]) {
      session[value.sessionId].push({ role: "user", content: value.query });
    } else {
      session[value.sessionId] = [
        {
          role: "system",
          content:
            "Answer only to Software or Code related queries,politely reject if not",
        },
        { role: "user", content: value.query },
      ];
    }
    const response = await groq.chat.completions.create({
      messages: session[value.sessionId],
      model: "llama-3.1-8b-instant",
    });

    session[value.sessionId].push({
      role: "assistant",
      content: response.choices[0].message.content,
    });
    res.status(200).json({
      result: response.choices[0].message.content,
    });
  } catch (error) {
    console.error(`Error:${error.message}`);
    res.status(error.status || 500).json({ Error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at PORT:${PORT}`);
});
