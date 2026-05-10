import Groq from "groq-sdk";
import express from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();

const groq = new Groq({ apiKey: process.env.API_KEY });

const PORT = process.env.SERVER_PORT || 3000;


app.use(express.json())

app.post("/query", async (req, res) => {
  try {
    let {query} = req.body;
    const response = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: query,
        },
      ],
      model: "llama-3.1-8b-instant",
    });

    res.status(200).json({
      result: response.choices[0].message.content,
    });
  } catch (error) {
    console.error(`Error:${error.message}`);
    res.status(500).json({Error:error.message})
  }
});

app.listen(PORT,()=>{
    console.log(`Server running at PORT:${PORT}`)
});
