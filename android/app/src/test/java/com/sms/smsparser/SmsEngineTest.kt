package com.sms.smsparser

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SmsEngineTest {

    @Test
    fun testClearCreditCardSpend() {
        val sms = "INR 1,250.00 spent on HDFC Bank Credit Card xx5678 at SWIGGY on 03-04-2026. Avl Limit: INR 1,45,300.00."
        val res = SmsEngine.process(sms)
        assertEquals("INCLUDE", res.decision)
        assertNull(res.excludeReason)
        assertEquals(1250.00, res.transaction?.amount ?: 0.0, 0.01)
        valueCheck("HDFC Bank", res.transaction?.bank)
        assertEquals("SWIGGY", res.transaction?.merchant)
        assertTrue(res.confidence > 0.85)
    }

    @Test
    fun testDebitCardExclusion() {
        val sms = "Transaction Alert: Rs. 500.00 debited from your HDFC Bank Debit Card ending 1234 at SWIGGY on 06-04-26."
        val res = SmsEngine.process(sms)
        assertEquals("EXCLUDE", res.decision)
        assertEquals("DEBIT_CARD", res.excludeReason)
        assertNull(res.transaction)
    }

    @Test
    fun testOtpExclusion() {
        val sms = "Use 458219 as your OTP for HDFC Bank Net Banking login. Valid for 5 mins. Do NOT share with anyone."
        val res = SmsEngine.process(sms)
        assertEquals("EXCLUDE", res.decision)
        assertEquals("OTP", res.excludeReason)
    }

    @Test
    fun testUpiSavingsExclusion() {
        val sms = "ICICI Bank Acct XX123 debited Rs 2,500.00 on 04-Apr-26 & credited to UPI/swiggy@hdfc/Payment. UPI Ref:240412345678."
        val res = SmsEngine.process(sms)
        assertEquals("EXCLUDE", res.decision)
        assertEquals("UPI_BANK_ACCOUNT", res.excludeReason)
    }

    @Test
    fun testFintechCoBrandedAttribution() {
        val sms = "Hey there, you've spent Rs 1836.00 to HOSPITALITY PVT DELHI IN on your Edge Federal Bank Credit Card ending 4422 on 07-04-2026."
        val res = SmsEngine.process(sms)
        assertEquals("INCLUDE", res.decision)
        valueCheck("Federal Bank", res.transaction?.bank)
    }

    @Test
    fun testRefundHandling() {
        val sms = "Refund of Rs 450.00 has been credited to your HDFC Card xx5678 from BIGBASKET on 12-04-26 against original txn dated 02-04-26."
        val res = SmsEngine.process(sms)
        assertEquals("INCLUDE", res.decision)
        assertEquals("REFUND", res.transaction?.type)
    }

    @Test
    fun testForeignCurrencyDetection() {
        val sms = "USD 49.99 spent on your Axis Bank Card XX9876 at NETFLIX.COM/US on 13-APR-26."
        val res = SmsEngine.process(sms)
        assertEquals("INCLUDE", res.decision)
        assertEquals("USD", res.transaction?.currency)
        assertEquals(49.99, res.transaction?.amount ?: 0.0, 0.01)
    }

    @Test
    fun testMalformedSmsHandling() {
        val sms = "Spent Rs. 2,4"
        val res = SmsEngine.process(sms)
        assertEquals("EXCLUDE", res.decision)
        assertEquals("MALFORMED_SMS", res.excludeReason)
        assertTrue(res.confidence <= 0.15)
    }

    private fun valueCheck(expected: String, actual: String?) {
        assertEquals(expected, actual)
    }
}