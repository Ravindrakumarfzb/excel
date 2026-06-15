const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
    {
        fileId: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true },
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

        transactionId: String,
        plazaId: String,
        laneId: String,
        laneDirection: String,
        identificationMechanism: String,

        transactionDateTime: Date,

        tagId: String,
        readDateTime: Date,

        journeyType: String,
        journeyAmount: Number,
        transactionAmount: Number,
        eNoticeAmount: Number,
        settlementAmount: Number,

        priceMode: String,
        netcTxnType: String,

        plazaVC: String,
        avc: String,
        mvc: String,

        vehicleRegNo: String,
        exceptionCode: String,

        acquirerId: String,
        issuerId: String,

        responseCode: String,
        transactionStatus: String,
        responseAmount: Number,

        txnClassification: String,
        acquirerBankSentTime: Date
    },
    {
        timestamps: true
    }
);

// allow additional dynamic fields per row
transactionSchema.add({ rawData: { type: mongoose.Schema.Types.Mixed }, ObjectData: { type: mongoose.Schema.Types.Mixed } });

module.exports = mongoose.model('Transaction', transactionSchema);
