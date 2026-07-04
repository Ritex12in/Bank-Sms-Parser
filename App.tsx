import React, { useEffect, useState } from 'react';
import { 
  StyleSheet, Text, View, FlatList, TouchableOpacity, Modal, SafeAreaView, ScrollView 
} from 'react-native';
import { NativeModules } from 'react-native';

const { BankSmsParser } = NativeModules;

const rawSamples = [
  "Sent Rs.450.00 From HDFC Bank A/C *4521 To BIGBASKET on 02/04/26. Ref 405617287211. Not You? Call 18002586161/SMS BLOCK CC to 7308080808 to block CC.",
  "INR 1,250.00 spent on HDFC Bank Credit Card xx5678 at SWIGGY on 03-04-2026. Avl Limit: INR 1,45,300.00.",
  "ICICI Bank Acct XX123 debited Rs 2,500.00 on 04-Apr-26 & credited to UPI/swiggy@hdfc/Payment. UPI Ref:240412345678. Call 18002662 if not you.",
  "Dear Customer, Rs 50000 credited to your A/c XX4521 on 05-04-2026 by SALARY-ACMECORP. Avl Bal: Rs 1,52,300.45.",
  "INR 320.00 spent using Axis Bank Card no. XX9876 on 06-APR-26 at AMAZON. Available Limit: INR 87,500.00.",
  "Transaction Alert: Rs. 500.00 debited from your HDFC Bank Debit Card ending 1234 at SWIGGY on 06-04-26.",
  "Spent Rs. 1200.00 on YES BANK Credit Card XX8888 at AMAZON on 07-04-26. Avl Lmt: Rs 78,500.",
  "Hey there, you've spent Rs 1836.00 to HOSPITALITY PVT DELHI IN on your Edge Federal Bank Credit Card ending 4422 on 07-04-2026. Tap to view your transactions in the Jupiter app.",
  "You've spent Rs. 849.00 at Blackwater Coffee, Gurgaon with your BOBCARD One Credit Card ending in XX9907 on 08-04-2026.",
  "Use 458219 as your OTP for HDFC Bank Net Banking login. Valid for 5 mins. Do NOT share with anyone.",
  "Avl Bal in your A/C XX4521 as on 08-04-26 is INR 1,02,450.30. Call 18002586161 for details.",
  "Your HDFC Bank Credit Card xx5678 bill of Rs 23,450.00 is due on 15-04-26. View your bill at hdfcbank.com/billview.",
  "Get flat 50% off + extra 10% cashback on travel bookings with HDFC Credit Cards this weekend. T&C apply. Visit hdfcbank.com/offers.",
  "Dear Customer, Rs 2,500 will be auto debited via E-Mandate from your HDFC Card XX5678 on 12-04-26 for NETFLIX_SUBSCRIPTION. Please maintain sufficient limit.",
  "Transaction Declined: Attempt to spend Rs. 9,999 on your ICICI Credit Card XX1122 at FOREIGN MERCHANT was declined due to insufficient credit limit.",
  "Your SIP of Rs 5,000 in Mirae Asset Large Cap Fund folio 12345678 has been debited from A/c XX4521 on 10-04-26.",
  "Your Rs 75,000.00 spend on HDFC Card xx5678 at CROMA-ELECTRONICS has been converted to EMI of Rs 6,847/month for 12 months at 13% interest.",
  "Finance charge of Rs 1,250.45 + GST Rs 225.08 has been debited from your HDFC Credit Card xx5678 for late payment on bill dated 31-03-2026.",
  "Payment of Rs 23,450.00 received towards your HDFC Bank Credit Card xx5678 on 11-04-26. Thank you.",
  "Rs 1,200 debited from A/c XX4521 via UPI on 11-04-26. UPI/P2A/MOHAN-SHARMA@OKAXIS/Personal. UPI Ref: 240411887211.",
  "Refund of Rs 450.00 has been credited to your HDFC Card xx5678 from BIGBASKET on 12-04-26 against original txn dated 02-04-26.",
  "USD 49.99 spent on your Axis Bank Card XX9876 at NETFLIX.COM/US on 13-APR-26. Foreign currency markup of 3.5% will be applied. INR equivalent will appear in statement.",
  "Premium of Rs 12,500 debited from A/c XX4521 on 13-04-26 for HDFC Life Insurance Policy XYZ-2026. Renewal complete.",
  "Rs.99 debited from A/c XX4521 via UPI on 14-04-26. UPI Ref: 240478234511 to NETFLIX-MONTHLY. Avl Bal: Rs 1,02,351.30.",
  "Spent Rs. 2,4"
];

interface Transaction {
  amount: number;
  currency: string;
  bank: string;
  cardLastFour: string | null;
  merchant: string;
  type: 'DEBIT' | 'CREDIT' | 'REFUND';
  date: string | null;
}

interface ParsedItem {
  rawSms: string;
  decision: 'INCLUDE' | 'EXCLUDE';
  excludeReason: string | null;
  transaction: Transaction | null;
  confidence: number;
}

export default function App() {
  const [data, setData] = useState<ParsedItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<ParsedItem | null>(null);

  useEffect(() => {
    // Calling Native Module Processing Bridge Layer
    BankSmsParser.parseSms(rawSamples)
      .then((parsed: ParsedItem[]) => setData(parsed))
      .catch((err: any) => console.error("Bridge Error: ", err));
  }, []);

  // Compute Aggregates for Dashboard Header Display
  const metrics = data.reduce((acc, current) => {
    if (current.decision === 'INCLUDE' && current.transaction) {
      acc.includedCount += 1;
      if (current.transaction.currency === 'INR') {
        if (current.transaction.type === 'DEBIT') {
          acc.totalInrDebit += current.transaction.amount;
        } else if (current.transaction.type === 'REFUND') {
          acc.totalInrCredit += current.transaction.amount;
        }
      }
    } else {
      acc.excludedCount += 1;
      const reason = current.excludeReason || 'UNKNOWN';
      acc.exclusionBreakdown[reason] = (acc.exclusionBreakdown[reason] || 0) + 1;
    }
    return acc;
  }, {
    includedCount: 0,
    excludedCount: 0,
    totalInrDebit: 0,
    totalInrCredit: 0,
    exclusionBreakdown: {} as Record<string, number>
  });

  return (
    <SafeAreaView style={styles.appContainer}>
      {/* 1. Summary Header */}
      <View style={styles.metricsHeader}>
        <Text style={styles.headerLabel}>Credit Dashboard Matrix</Text>
        <View style={styles.metricRow}>
          <Text style={styles.metricItem}>Included: <Text style={styles.txtBold}>{metrics.includedCount}</Text></Text>
          <Text style={styles.metricItem}>Excluded: <Text style={styles.txtBold}>{metrics.excludedCount}</Text></Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={[styles.metricItem, styles.txtGreen]}>INR Spend: ₹{metrics.totalInrDebit.toFixed(2)}</Text>
          <Text style={[styles.metricItem, styles.txtBlue]}>INR Refund: ₹{metrics.totalInrCredit.toFixed(2)}</Text>
        </View>
        <Text style={styles.breakdownTitle}>Top Exclusions Breakdown:</Text>
        <Text style={styles.breakdownText}>
          {Object.entries(metrics.exclusionBreakdown).map(([k, v]) => `${k}: ${v}`).join(' | ')}
        </Text>
      </View>

      {/* 2. Unified Result List Rendering */}
      <FlatList
        data={data}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item }) => {
          const isIncluded = item.decision === 'INCLUDE';
          return (
            <TouchableOpacity 
              style={[styles.rowContainer, !isIncluded && styles.rowExcludedDimmed]} 
              onPress={() => setSelectedItem(item)}
            >
              <View style={styles.rowLayout}>
                {isIncluded && item.transaction ? (
                  <>
                    <View style={styles.badgeAvatar}>
                      <Text style={styles.badgeAvatarText}>{item.transaction.bank.substring(0, 2)}</Text>
                    </View>
                    <View style={styles.rowDetails}>
                      <Text style={styles.merchantText}>{item.transaction.merchant}</Text>
                      <Text style={styles.subText}>{item.transaction.bank} • {item.transaction.date || 'No Date'}</Text>
                    </View>
                    <View style={styles.valueContainer}>
                      <Text style={[styles.amountText, item.transaction.type === 'REFUND' && styles.txtBlue]}>
                        {item.transaction.type === 'REFUND' ? '+' : '-'}{item.transaction.currency} {item.transaction.amount}
                      </Text>
                      <Text style={styles.confidenceText}>Conf: {(item.confidence * 100).toFixed(0)}%</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.rowDetails}>
                      <View style={styles.chipWrapper}>
                        <Text style={styles.chipText}>{item.excludeReason}</Text>
                      </View>
                      <Text numberOfLines={1} style={styles.rawSmsPreview}>{item.rawSms}</Text>
                    </View>
                    <Text style={styles.confidenceText}>Conf: {(item.confidence * 100).toFixed(0)}%</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* 3. Deep Analysis Detail Modal Layer */}
      <Modal visible={selectedItem !== null} animationType="slide" transparent>
        <View style={styles.modalViewport}>
          <View style={styles.modalContentCard}>
            <Text style={styles.modalTitle}>SMS Parse Analytics</Text>
            <ScrollView style={styles.modalScrollView}>
              <Text style={styles.metaLabel}>Raw Transmission Context:</Text>
              <Text style={styles.metaRawSms}>{selectedItem?.rawSms}</Text>
              
              <Text style={styles.metaLabel}>Structural Parameters:</Text>
              <Text style={styles.metaField}>Decision Status: <Text style={styles.txtBold}>{selectedItem?.decision}</Text></Text>
              <Text style={styles.metaField}>Exclusion Exception: <Text style={styles.txtBold}>{selectedItem?.excludeReason || 'N/A'}</Text></Text>
              <Text style={styles.metaField}>Engine Certainty: <Text style={styles.txtBold}>{(selectedItem ? selectedItem.confidence * 100 : 0).toFixed(0)}%</Text></Text>
              
              {selectedItem?.transaction && (
                <>
                  <Text style={styles.metaLabel}>Extracted Entity Attributes:</Text>
                  <Text style={styles.metaField}>Issuer Identity: {selectedItem.transaction.bank}</Text>
                  <Text style={styles.metaField}>Terminal Merchant: {selectedItem.transaction.merchant}</Text>
                  <Text style={styles.metaField}>Financial Volumetric: {selectedItem.transaction.currency} {selectedItem.transaction.amount}</Text>
                  <Text style={styles.metaField}>Operational Classification: {selectedItem.transaction.type}</Text>
                  <Text style={styles.metaField}>Account Mapping Suffix: **** {selectedItem.transaction.cardLastFour || 'Unknown'}</Text>
                  <Text style={styles.metaField}>Normalized Time Value: {selectedItem.transaction.date || 'Null Value'}</Text>
                </>
              )}
            </ScrollView>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedItem(null)}>
              <Text style={styles.closeBtnText}>Dismiss View</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  appContainer: { flex: 1, backgroundColor: '#F8F9FA' },
  metricsHeader: { backgroundColor: '#FFFFFF', padding: 16, borderBottomWidth: 1, borderBottomColor: '#E9ECEF', marginBottom: 8 },
  headerLabel: { fontSize: 18, fontWeight: '700', color: '#212529', marginBottom: 12 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  metricItem: { fontSize: 14, color: '#495057' },
  breakdownTitle: { fontSize: 12, fontWeight: '600', color: '#6C757D', marginTop: 10, marginBottom: 2 },
  breakdownText: { fontSize: 11, color: '#868E96', lineHeight: 14 },
  rowContainer: { backgroundColor: '#FFFFFF', padding: 14, marginHorizontal: 12, marginVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#E9ECEF' },
  rowExcludedDimmed: { backgroundColor: '#E9ECEF', opacity: 0.65 },
  rowLayout: { flexDirection: 'row', alignItems: 'center' },
  badgeAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#0D6EFD', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  badgeAvatarText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  rowDetails: { flex: 1, justifyContent: 'center' },
  merchantText: { fontSize: 15, fontWeight: '600', color: '#212529' },
  subText: { fontSize: 12, color: '#6C757D', marginTop: 2 },
  valueContainer: { alignItems: 'flex-end' },
  amountText: { fontSize: 15, fontWeight: '700', color: '#DC3545' },
  confidenceText: { fontSize: 11, color: '#6C757D', marginTop: 4 },
  chipWrapper: { backgroundColor: '#6C757D', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, alignSelf: 'flex-start', marginBottom: 4 },
  chipText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  rawSmsPreview: { fontSize: 12, color: '#495057', fontStyle: 'italic' },
  modalViewport: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContentCard: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, maxHeight: '80%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#212529', marginBottom: 14 },
  modalScrollView: { marginBottom: 20 },
  metaLabel: { fontSize: 13, fontWeight: '700', color: '#0D6EFD', marginTop: 12, marginBottom: 4, textTransform: 'uppercase' },
  metaRawSms: { backgroundColor: '#F8F9FA', padding: 10, borderRadius: 6, fontSize: 12, color: '#212529', fontStyle: 'italic', borderWidth: 1, borderColor: '#E9ECEF' },
  metaField: { fontSize: 14, color: '#495057', marginVertical: 3 },
  closeBtn: { backgroundColor: '#212529', padding: 12, borderRadius: 8, alignItems: 'center' },
  closeBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  txtBold: { fontWeight: '700' },
  txtGreen: { color: '#198754', fontWeight: '600' },
  txtBlue: { color: '#0D6EFD', fontWeight: '600' }
});