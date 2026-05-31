import { error } from 'console';
import fs from 'fs';

const readStream = fs.createReadStream('./sample.txt',{highWaterMark:16});
const writeStream = fs.createWriteStream('./output.txt',{highWaterMark:1});

readStream.on('data',(chunk)=>{
    console.log(`Data arrived`)
    console.log(chunk)
    console.log(`${chunk},${Buffer.isBuffer(chunk)}`);
    console.log(chunk.toString('utf-8'));
   const canWrite= writeStream.write(chunk.toString('utf-8'))
    if(!canWrite) {
        console.log(`Buffer not empty stop reading!`)
        readStream.pause();
        writeStream.once('drain',()=>{
        console.log(`Buffer empty now read the file`)
        readStream.resume()
    })
    }
    console.log(`Done for now,will start if receive data again`)
})


readStream.on('end',()=>{
    console.log(`Finished reading a file`)
    writeStream.end()
})
readStream.on('error',(err)=>{
    console.error(`Error:${err.message}`)
});
writeStream.on('finish',()=>{
    console.log(`Done writing in a file`)
})
