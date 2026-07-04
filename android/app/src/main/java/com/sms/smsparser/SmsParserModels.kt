package com.sms.smsparser

import java.util.regex.Pattern

data class ParsedResult(
    val rawSms: String,
    val decision: String,      
    val excludeReason: String?, 
    val transaction: TransactionDetail?,
    val confidence: Double
)

data class TransactionDetail(
    val amount: Double,
    val currency: String,
    val bank: String,
    val cardLastFour: String?,
    val merchant: String,
    val type: String,           
    val date: String?           
)

data class ExclusionPattern(val reason: String, val regex: Pattern)
data class BankPattern(val canonicalName: String, val regex: Pattern)
data class CurrencyPattern(val code: String, val regex: Pattern)
data class TypePattern(val type: String, val regex: Pattern)

object ParserConfig {
    val currencies = listOf(
        CurrencyPattern("INR", Pattern.compile("(?i)\\b(INR|Rs\\.?)\\b")),
        CurrencyPattern("USD", Pattern.compile("(?i)\\bUSD\\b")),
        CurrencyPattern("EUR", Pattern.compile("(?i)\\bEUR\\b")),
        CurrencyPattern("AED", Pattern.compile("(?i)\\bAED\\b"))
    )

    val exclusions = listOf(
        ExclusionPattern("OTP", Pattern.compile("(?i)\\b(otp|one time password|secret code|use\\s+\\d+\\s+as)\\b")),
        ExclusionPattern("DEBIT_CARD", Pattern.compile("(?i)\\b(debit card|dc ending)\\b")),
        ExclusionPattern("UPI_BANK_ACCOUNT", Pattern.compile("(?i)(\\bvia upi\\b|\\bupi/|\\btransfer to upi\\b|\\bupi ref\\b)")),
        ExclusionPattern("SAVINGS_ACCOUNT", Pattern.compile("(?i)\\b(a/c|acct|account)\\s+.*\\b(debited|credited)\\b(?!.*card)")),
        ExclusionPattern("BALANCE_ALERT", Pattern.compile("(?i)\\b(avl bal|available balance|balance in your a/c)\\b")),
        ExclusionPattern("BILL_DUE", Pattern.compile("(?i)\\b(bill of|statement due|amount due|is due on)\\b")),
        ExclusionPattern("OFFER", Pattern.compile("(?i)\\b(flat \\d+% off|cashback|get flat|offer)\\b")),
        ExclusionPattern("FUTURE_AUTO_DEBIT", Pattern.compile("(?i)\\b(will be auto debited|e-mandate|scheduled auto debit)\\b")),
        ExclusionPattern("DECLINED", Pattern.compile("(?i)\\b(declined|failed|rejected|insufficient credit limit)\\b")),
        ExclusionPattern("EMI_CONVERSION", Pattern.compile("(?i)\\b(converted to emi|emi of)\\b")),
        ExclusionPattern("FEE_OR_CHARGE", Pattern.compile("(?i)\\b(finance charge|late payment|gst|processing fee)\\b")),
        ExclusionPattern("CARD_PAYMENT", Pattern.compile("(?i)\\b(payment of.*received towards|payment received for your card)\\b")),
        ExclusionPattern("INVESTMENT", Pattern.compile("(?i)\\b(sip of|mutual fund|folio)\\b")),
        ExclusionPattern("INSURANCE", Pattern.compile("(?i)\\b(premium of|life insurance|policy)\\b"))
    )

    
    val banks = listOf(
        BankPattern("HDFC Bank", Pattern.compile("(?i)\\b(HDFC|HDFC Bank)\\b")),
        BankPattern("ICICI Bank", Pattern.compile("(?i)\\b(ICICI|ICICI Bank)\\b")),
        BankPattern("Axis Bank", Pattern.compile("(?i)\\b(Axis|Axis Bank)\\b")),
        BankPattern("YES BANK", Pattern.compile("(?i)\\b(YES|YES BANK)\\b")),
        BankPattern("Federal Bank", Pattern.compile("(?i)\\b(Edge Federal|Federal Bank|Jupiter)\\b")),
        BankPattern("Bank of Baroda", Pattern.compile("(?i)\\b(BOBCARD|BOBCARD One|Bank of Baroda)\\b"))
    )

    val transactionTypes = listOf(
        TypePattern("REFUND", Pattern.compile("(?i)\\b(refund|reversed|credited back)\\b")),
        TypePattern("CREDIT", Pattern.compile("(?i)\\b(credited|received)\\b")),
        TypePattern("DEBIT", Pattern.compile("(?i)\\b(spent|debited|charged|txn at)\\b"))
    )
}