import Groq from "groq-sdk";
import express from "express";
import dotenv from "dotenv";
import joi from "joi";
import redis from "./redis.js";
dotenv.config({ quiet: true });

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

app.post("/query", async (req, res) => {
  res.setHeader('Content-Type','text/event-stream')
  try {
    let { error, value } = userQuerySchema.validate(req.body);
    if (error) {
      const err = new Error(error.message);
      err.status = 400;
      throw err;
    }

    let fetchUserHistory = await redis.get(value.sessionId);
    let parsedUserHistory,newChat;
    if (!fetchUserHistory) {
       newChat = [
        {
          role: "system",
          content: "Answer only to code or software related queries",
        },
        {
          role: "user",
          content: value.query,
        },
      ];
    } else {
      parsedUserHistory = JSON.parse(fetchUserHistory);
      parsedUserHistory.push({ role: "user", content: value.query });
    }

    const response = await groq.chat.completions.create({
      messages: newChat||parsedUserHistory,
      model: "llama-3.1-8b-instant",
      stream:true//to stream the chunks
    });

    for await(const chunk of response)
    {
      if(chunk.choices[0]?.delta?.content) {
        // process.stdout.write(chunk.choices[0].delta.content)
        //standard sse format
       res.write(`data: ${chunk.choices[0].delta.content+`\n\n`}`)
      // res.write(chunk.choices[0].delta.content)
      }
      // let content = chunk.choices[0]?.delta?.content
      // if(content )res.write(content)
    }
    res.end()

    if(newChat) newChat.push(response.choices[0].message)
    else parsedUserHistory.push(response.choices[0].message);

    await redis.set(
      value.sessionId,
      JSON.stringify(newChat||parsedUserHistory),
      "EX",
      600,
    );

    // res.status(200).json({
    //   result: response.choices[0].message.content,
    // });
  } catch (error) {
    console.error(`Error:${error.message}`);
    res.status(error.status || 500).json({ Error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at PORT:${PORT}`);
});
