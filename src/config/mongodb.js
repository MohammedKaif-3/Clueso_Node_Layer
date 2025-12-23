import mongoose from 'mongoose';
import { Logger } from './index';

const connectDB = async() => {

    mongoose.connect(`${process.env.DBURL}clueso_auth`).then(() => {
        console.log("Database Connected")
        Logger.info('[NODE Config]: Database Connected')
    }).catch((err) => {
        console.log(err.message)
    })
}

export default connectDB;