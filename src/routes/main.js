import Groq from "groq-sdk";
import express from "express";
import dotenv from "dotenv";
import joi from 'joi'
dotenv.config();

const app = express();

const groq = new Groq({ apiKey: process.env.API_KEY });

const PORT = process.env.SERVER_PORT || 3000;

app.use(express.json());

const userQuerySchema = joi.object({
  query:joi.string().trim().required().messages({
    'string.empty':`Query cannot be empty`,
    'string.required':`Input Query is required`
  })
})




app.post("/query", async (req, res) => {
  try {
    let {error,value} = userQuerySchema.validate(req.body);
    if(error) {
      const err = new Error(error.message)
      err.status=400
      throw err
    }
    const response = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content:
            "Answer only to Software or Code related queries,politely reject if not",
        },
        {
          role: "user",
          content: value.query,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    res.status(200).json({
      result: response.choices[0].message.content,
    });
  } catch (error) {
    console.error(`Error:${error.message}`);
    res.status(error.status||500).json({ Error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at PORT:${PORT}`);
});
