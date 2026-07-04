package com.sms.smsparser

import com.facebook.react.bridge.*

class BankSmsParserModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "BankSmsParser"

    @ReactMethod
    fun parseSms(samples: ReadableArray, promise: Promise) {
        try {
            val resultArray = Arguments.createArray()
            for (i in 0 until samples.size()) {
                val rawSms = samples.getString(i) ?: ""
                val out = SmsEngine.process(rawSms)
                
                val outMap = Arguments.createMap().apply {
                    putString("rawSms", out.rawSms)
                    putString("decision", out.decision)
                    putString("excludeReason", out.excludeReason)
                    putDouble("confidence", out.confidence)
                    
                    if (out.transaction != null) {
                        val txnMap = Arguments.createMap().apply {
                            putDouble("amount", out.transaction.amount)
                            putString("currency", out.transaction.currency)
                            putString("bank", out.transaction.bank)
                            putString("cardLastFour", out.transaction.cardLastFour)
                            putString("merchant", out.transaction.merchant)
                            putString("type", out.transaction.type)
                            putString("date", out.transaction.date)
                        }
                        putMap("transaction", txnMap)
                    } else {
                        putNull("transaction")
                    }
                }
                resultArray.pushMap(outMap)
            }
            promise.resolve(resultArray)
        } catch (e: Exception) {
            promise.reject("PARSING_ERROR", e.localizedMessage, e)
        }
    }
}