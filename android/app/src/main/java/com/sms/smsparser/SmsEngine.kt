package com.sms.smsparser

import java.text.SimpleDateFormat
import java.util.Locale
import java.util.regex.Pattern

object SmsEngine {

    fun process(rawSms: String): ParsedResult {
        // 1. Check for Malformed / Dead SMS Fragments
        if (rawSms.trim().length < 15 || !rawSms.contains(" ")) {
            return ParsedResult(rawSms, "EXCLUDE", "MALFORMED_SMS", null, 0.10)
        }

        // 2. High Priority Exclusion Checking Pipeline
        for (rule in ParserConfig.exclusions) {
            if (rule.regex.matcher(rawSms).find()) {
                return ParsedResult(rawSms, "EXCLUDE", rule.reason, null, 0.95)
            }
        }

        val creditCardPattern = Pattern.compile("(?i)\\b(card|cc|bobcard)\\b")
        if (!creditCardPattern.matcher(rawSms).find()) {
            return ParsedResult(rawSms, "EXCLUDE", "LOW_CONFIDENCE", null, 0.40)
        }

        var extractedAmount: Double? = null
        val amountPattern = Pattern.compile("(?i)(?:Rs\\.?|INR|USD|EUR|AED)\\s*([0-9,]+\\.[0-9]{2}|[0-9,]+)")
        val amountMatcher = amountPattern.matcher(rawSms)
        if (amountMatcher.find()) {
            val rawAmt = amountMatcher.group(1)?.replace(",", "")
            extractedAmount = rawAmt?.toDoubleOrNull()
        }

        var detectedCurrency = "INR" // Fallback Default
        for (curr in ParserConfig.currencies) {
            if (curr.regex.matcher(rawSms).find()) {
                detectedCurrency = curr.code
                break
            }
        }

        var resolvedBank: String? = null
        for (bankRule in ParserConfig.banks) {
            if (bankRule.regex.matcher(rawSms).find()) {
                resolvedBank = bankRule.canonicalName
                break
            }
        }

        var cardLastFour: String? = null
        val cardDigitsPattern = Pattern.compile("(?i)(?:xx|ending\\s+in\\s+xx|ending\\s+)(\\d{4})")
        val cardMatcher = cardDigitsPattern.matcher(rawSms)
        if (cardMatcher.find()) {
            cardLastFour = cardMatcher.group(1)
        }

        var extractedMerchant = "UNKNOWN"
        val merchantPattern = Pattern.compile("(?i)(?:at|to)\\s+([A-Z0-9_\\s\\.-]+?)(?:\\s+on|\\s+with|\\s+balance|\\s+avl|\\s+Ref|\\.|$)", Pattern.CASE_INSENSITIVE)
        val merchantMatcher = merchantPattern.matcher(rawSms)
        if (merchantMatcher.find()) {
            val normalized = merchantMatcher.group(1)?.trim() ?: ""
            if (normalized.isNotEmpty() && !normalized.contains("Bank", ignoreCase = true)) {
                extractedMerchant = normalized
            }
        }

        var txnType = "DEBIT" // Standard Fallback
        for (typePattern in ParserConfig.transactionTypes) {
            if (typePattern.regex.matcher(rawSms).find()) {
                txnType = typePattern.type
                break
            }
        }

        val extractedDate = parseIsoDate(rawSms)

        // 5. Deductive Confidence Engine
        var confidence = 1.00
        if (resolvedBank == null) { resolvedBank = "Unknown Bank"; confidence -= 0.30 }
        if (extractedAmount == null) confidence -= 0.40
        if (extractedMerchant == "UNKNOWN") confidence -= 0.15
        if (extractedDate == null) confidence -= 0.10

        confidence = confidence.coerceIn(0.00, 1.00)

        return if (confidence >= 0.60 && extractedAmount != null) {
            ParsedResult(
                rawSms = rawSms,
                decision = "INCLUDE",
                excludeReason = null,
                transaction = TransactionDetail(
                    amount = extractedAmount,
                    currency = detectedCurrency,
                    bank = resolvedBank,
                    cardLastFour = cardLastFour,
                    merchant = extractedMerchant,
                    type = txnType,
                    date = extractedDate
                ),
                confidence = confidence
            )
        } else {
            ParsedResult(rawSms, "EXCLUDE", "LOW_CONFIDENCE", null, confidence)
        }
    }

    private fun parseIsoDate(text: String): String? {
        val formats = listOf(
            Pair("\\d{2}-\\d{2}-\\d{4}", "dd-MM-yyyy"),
            Pair("\\d{2}/\\d{2}/\\d{2}", "dd/MM/yy"),
            Pair("\\d{2}-[A-Za-z]{3}-\\d{2}", "dd-MMM-yy")
        )
        for ((regex, formatStr) in formats) {
            val matcher = Pattern.compile(regex).matcher(text)
            if (matcher.find()) {
                return try {
                    val sdfInput = SimpleDateFormat(formatStr, Locale.ENGLISH)
                    val dateObj = sdfInput.parse(matcher.group(0) ?: "")
                    val sdfOutput = SimpleDateFormat("yyyy-MM-mm", Locale.US)
                    dateObj?.let { sdfOutput.format(it) }
                } catch (e: Exception) {
                    null
                }
            }
        }
        return null
    }
}