const mongoose = require("mongoose");

const mongoUri = process.env.MONGO_URI;

const connectDb = async () => {
  try {

    await mongoose.connect(mongoUri);
    console.log("MongoDB Connected");


  } catch (error) {

    console.log("MongoDB Connection Error:", error.message);
    process.exit(1);

  }
}

module.exports = connectDb;
