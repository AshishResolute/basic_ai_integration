import {Redis} from 'ioredis';

const redisClient = new Redis()

redisClient.on('error',()=>{
    console.error(`Redis connection failed!`)
})

redisClient.on('connect',()=>{
    console.log(`Redis connected locally!`)
})

export default redisClient