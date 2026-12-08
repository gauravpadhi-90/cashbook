# Makes the made-up statements the tests read (no real data). Run: python3 make_fixtures.py
import datetime as dt, random
import xlwt, openpyxl
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib import pdfencrypt

random.seed(7)

# 1. TMB-style old Excel (.xls): title lines, spread-out columns, newest first, numbers and text dates,
#    long remarks (so the strings table runs over Excel's record size), one wrapped remark.
wb = xlwt.Workbook(); ws = wb.add_sheet('Statement')
ws.write(0, 2, 'TAMILNAD MERCANTILE BANK LTD'); ws.write(1, 2, 'Account Name : SUNRISE WEAVES')
ws.write(2, 2, 'Account No : 123100050012345'); ws.write(3, 2, 'Statement from 01/11/2026 to 30/11/2026')
heads = {2: 'Date', 7: 'Value Date', 10: 'CHQ NO', 13: 'Remarks', 17: 'Debit', 20: 'Credit', 23: 'Balance'}
for c, h in heads.items(): ws.write(5, c, h)
rows = []; bal = 250000.00; day = dt.date(2026, 11, 1)
for i in range(240):
    if i and i % 8 == 0: day += dt.timedelta(days=1)
    if i % 5 == 0: dr, cr = 0, round(random.uniform(1000, 90000), 2)
    else: dr, cr = round(random.uniform(100, 20000), 2), 0
    bal = round(bal - dr + cr, 2)
    party = ['DGVCL', 'RAMESH TRADERS', 'SURESH PATEL', 'KRISHNA YARN', 'SURAT TEXTILE MILLS PVT LTD'][i % 5]
    text = 'UPI/%s/%012d/%s/PAYMENT FOR INVOICE NO %d LONG NARRATION TEXT %d' % ('DR' if dr else 'CR', 400000000000 + i, party, 1000 + i, i)
    rows.append((day, text, dr, cr, bal))
r = 6
date_style = xlwt.easyxf(num_format_str='dd/mm/yyyy')
for k, (day, text, dr, cr, bal) in enumerate(reversed(rows)):
    if k % 2: ws.write(r, 2, day, date_style)
    else: ws.write(r, 2, day.strftime('%d/%m/%Y'))
    ws.write(r, 7, day.strftime('%d/%m/%Y')); ws.write(r, 13, text if k != 3 else text[:30])
    if dr: ws.write(r, 17, dr)
    if cr: ws.write(r, 20, cr)
    ws.write(r, 23, bal)
    r += 1
    if k == 3: ws.write(r, 13, text[30:]); r += 1
ws.write(r + 1, 2, 'Closing Balance'); ws.write(r + 1, 23, rows[-1][4])
wb.save('tmb.xls')

# 2. HDFC-style .xlsx: real Excel dates, newest first.
wb = openpyxl.Workbook(); ws = wb.active; ws.title = 'Sheet1'
ws.append(['HDFC BANK Ltd.']); ws.append(['Account No : 50100123456789']); ws.append([])
ws.append(['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'])
bal = 10000.0; data = []
for i in range(12):
    d = dt.date(2026, 12, 1 + i)
    w, dep = (500.0 + i, None) if i % 3 else (None, 2000.0)
    bal = round(bal - (w or 0) + (dep or 0), 2)
    data.append([d, 'NEFT CR-ICIC0001234-ANIL PATEL' if dep else 'POS 4375XXXX1234 ATM CASH WDL', '0000%06d' % i, d, w, dep, bal])
for row in reversed(data):
    ws.append(row); ws.cell(ws.max_row, 1).number_format = 'dd/mm/yy'; ws.cell(ws.max_row, 4).number_format = 'dd/mm/yy'
wb.save('hdfc.xlsx')

# 3. SBI-style CSV: "1 Dec 2026" dates, amounts with commas, oldest first.
with open('sbi.csv', 'w') as f:
    f.write('State Bank of India\nAccount Number,00000031234567890\n\n')
    f.write('Txn Date,Value Date,Description,Ref No./Cheque No.,Debit,Credit,Balance\n')
    f.write('1 Dec 2026,1 Dec 2026,BY TRANSFER-NEFT KRISHNA YARN,TX123,,"1,00,000.00","1,50,000.00"\n')
    f.write('2 Dec 2026,2 Dec 2026,TO TRANSFER-UPI DGVCL,UP9,"12,340.50",,"1,37,659.50"\n')
    f.write('2 Dec 2026,2 Dec 2026,SMS ALERT CHARGES,,17.70,,"1,37,641.80"\n')

# 4. Credit card bill PDF with a password.
enc = pdfencrypt.StandardEncryption('test1234', canPrint=1)
c = canvas.Canvas('card.pdf', pagesize=A4, encrypt=enc)
c.setFont('Helvetica-Bold', 12); c.drawString(40, 800, 'HDFC Bank Credit Card Statement')
c.setFont('Helvetica', 10)
c.drawString(40, 780, 'Card No: 4375 XXXX XXXX 1234'); c.drawString(320, 780, 'Statement Date: 15/12/2026')
c.drawString(40, 765, 'Payment Due Date'); c.drawString(160, 765, '04/01/2027')
c.drawString(320, 765, 'Total Amount Due'); c.drawString(440, 765, '12,345.00')
c.drawString(320, 750, 'Minimum Amount Due'); c.drawString(440, 750, '620.00')
y = 710
c.setFont('Helvetica-Bold', 10); c.drawString(40, y, 'Date'); c.drawString(120, y, 'Transaction Description'); c.drawString(460, y, 'Amount (in Rs.)')
c.setFont('Helvetica', 10)
items = [('17/11/2026', 'AMAZON PAY INDIA', '1,299.00'), ('20/11/2026', 'PAYMENT RECEIVED - THANK YOU', '8,000.00 Cr'),
         ('25/11/2026', 'HDFC INSTA LOAN EMI 3/24', '5,000.00'), ('25/11/2026', 'INTEREST ON EMI', '1,250.00'),
         ('25/11/2026', 'IGST ON INTEREST', '225.00'), ('02/12/2026', 'SWIGGY BANGALORE', '410.50'), ('02/12/2026', 'SWIGGY BANGALORE', '410.50')]
for d, t, a in items:
    y -= 18; c.drawString(40, y, d); c.drawString(120, y, t); c.drawRightString(540, y, a)
c.save()

# 5. A bank PDF over two pages: a two-line header, an overdraft (Dr) balance, wrapped remarks, footers.
c = canvas.Canvas('od.pdf', pagesize=A4)
def head(c, y):
    c.setFont('Helvetica-Bold', 9)
    for x, a, b in [(40, 'Txn', 'Date'), (100, 'Particulars', ''), (330, 'Withdrawal', 'Amount'), (410, 'Deposit', 'Amount'), (490, 'Balance', '')]:
        c.drawString(x, y, a)
        if b: c.drawString(x, y - 11, b)
    c.setFont('Helvetica', 9)
c.setFont('Helvetica', 10); c.drawString(40, 800, 'Tamilnad Mercantile Bank Ltd - OD Account'); c.drawString(40, 786, 'A/c No. 112233445566 7788')
head(c, 760); y = 735; bal = -200000.00
lines = [('01-12-2026', 'INT ON OD NOV 2026', 2345.00, 0), ('02-12-2026', 'NEFT TO RAMESH TRADERS FOR YARN PURCHASE', 50000.00, 0),
         ('03-12-2026', 'BY CLG CHQ 123456 KRISHNA', 0, 75000.00)]
for i, (d, t, w, dep) in enumerate(lines):
    bal = round(bal - w + dep, 2)
    c.drawString(40, y, d); c.drawString(100, y, t[:30])
    if w: c.drawRightString(390, y, '{:,.2f}'.format(w))
    if dep: c.drawRightString(470, y, '{:,.2f}'.format(dep))
    c.drawRightString(560, y, '{:,.2f} Dr'.format(abs(bal)))
    if len(t) > 30: y -= 11; c.drawString(100, y, t[30:])
    y -= 16
c.drawString(40, 60, 'Page 1 of 2'); c.showPage()
c.setFont('Helvetica', 9); c.drawString(40, 800, 'Statement continued'); head(c, 780); y = 755
for d, t, w, dep in [('05-12-2026', 'SMS CHGS', 17.70, 0), ('06-12-2026', 'CASH DEPOSIT SELF', 0, 20000.00)]:
    bal = round(bal - w + dep, 2)
    c.drawString(40, y, d); c.drawString(100, y, t)
    if w: c.drawRightString(390, y, '{:,.2f}'.format(w))
    if dep: c.drawRightString(470, y, '{:,.2f}'.format(dep))
    c.drawRightString(560, y, '{:,.2f} Dr'.format(abs(bal))); y -= 16
c.drawString(40, 60, 'Page 2 of 2'); c.drawString(300, 60, 'Closing balance {:,.2f} Dr'.format(abs(bal))); c.save()

# 6. An "xls" that is really an HTML table.
with open('html.xls', 'w') as f:
    f.write('<html><body><p>Bank of Baroda</p><p>Account No: 98760100001111</p><table>'
            '<tr><th>Tran Date</th><th>Particulars</th><th>Debit</th><th>Credit</th><th>Balance</th></tr>'
            '<tr><td>04-12-2026</td><td>TO CASH</td><td>5,000.00</td><td></td><td>45,000.00</td></tr>'
            '<tr><td>05-12-2026</td><td>BY NEFT &amp; RTGS</td><td></td><td>10,000.00</td><td>55,000.00</td></tr>'
            '</table></body></html>')
print('fixtures made')
