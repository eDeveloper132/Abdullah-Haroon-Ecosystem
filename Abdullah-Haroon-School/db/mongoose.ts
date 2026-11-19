     import "dotenv/config";
     import mongoose from 'mongoose';
     import chalk from 'chalk';

     let isConnected: boolean = false;
    
    export const connectDB = async () => {
      if (isConnected && mongoose.connection.readyState === 1) {
        return;
      }
      const uri = process.env.MONGODB_URI;
      if (!uri) {
        throw new Error('MONGODB_URI is not defined in environment variables');
      }
      try {
        mongoose.set('bufferCommands', false);

        const db = await mongoose.connect(uri);

        isConnected = mongoose.connection.readyState === 1;
        console.log(chalk.green('MongoDB connected successfully'));
      } catch (err) {
        console.error(chalk.red('MongoDB connection error:'), err);
        isConnected = false;
        throw err;
      }
    };