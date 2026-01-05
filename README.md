# Digital Facial Recognition Attendance System

<img width="1919" height="993" alt="image" src="https://github.com/user-attachments/assets/e5b58429-70fa-4230-8d5c-47fc37f210e5" />

The Digital Facial Recognition Attendance System is an advanced, automated system designed to track and manage attendance efficiently using facial recognition technology 🙂🔍. Unlike traditional methods (manual registers 📝 or RFID cards 💳), this system uses computer vision 🤖 and AI 🧠 to identify individuals in real-time ⏱️, ensuring accuracy ✅, security 🔐, and time-saving management ⏳.

## ✨ Key Features

### Core Functionality
- **Facial Recognition 🙂🔍**: Utilizes AI and deep learning 🧠📊 to detect and recognize faces in real-time. Each person is uniquely identified to prevent proxy attendance 🚫.
- **Automated Attendance Logging 🖥️✅**: Marks attendance automatically, eliminating manual entry errors.
- **Database Integration 💾📂**: Stores records securely (SQLite) for easy retrieval, analysis 📈, and reporting.
- **User Management 👤⚙️**: Admins can add, update, or remove users along with facial data.

### New Enhanced Features
- **Student Management Dashboard 👥**: Complete CRUD operations for student records with search and filter capabilities
- **Real-time Statistics 📊**: Live dashboard showing total students, today's attendance, attendance rate, and total records
- **Advanced Analytics 📈**: Interactive charts showing attendance trends over the last 30 days
- **Export Options 📄**: Download attendance records in both CSV and PDF formats
- **Dark Mode 🌙**: Toggle between light and dark themes for comfortable viewing
- **Toast Notifications 🔔**: Real-time feedback for all user actions
- **Student Profile View 👤**: Individual student details with complete attendance history
- **Enhanced UI/UX 🎨**: Modern glassmorphism design with smooth animations and transitions
- **Responsive Design 📱**: Works seamlessly on desktop, tablet, and mobile devices
- **Search & Filter 🔍**: Quickly find students and attendance records
- **Live Recognition Status 🎥**: Real-time feedback during face recognition with confidence scores

### Security & Accuracy
- **Security & Accuracy 🔐🎯**: Works even in varied lighting 🌙💡 and with masks 😷 or glasses 🕶️.
- **Optional SMS Notifications ✉️📱**: Can send SMS alerts about attendance status via Amazon SNS.

## 📍 Applications

- 🏫 Schools, colleges, and universities
- 🏢 Corporate offices for employee tracking
- 🎓 Workshops, seminars, and training programs

## 🛠️ Technology Stack

**Backend:**
- Python 🐍
- Flask 🌐 (Web Framework)
- SQLite3 💾 (Database)

**Computer Vision & ML:**
- OpenCV 📷 (Image Processing)
- Mediapipe (Face Detection)
- RandomForestClassifier 🧩 (Face Recognition)
- scikit-learn (Machine Learning)

**Frontend:**
- HTML5 | CSS3 | JavaScript
- Bootstrap 5 (Responsive Framework)
- Font Awesome (Icons)
- Chart.js (Data Visualization)

**Optional Integrations:**
- Amazon SNS (SMS Notifications)
- ReportLab (PDF Generation)

## 💡 Benefits

✅ Reduces manual effort & paperwork  
✅ Ensures accuracy & prevents fraudulent attendance  
✅ Provides real-time data & analytics 📈  
✅ Scalable for institutions of any size 🌍  
✅ Modern, intuitive interface  
✅ Comprehensive student management  
✅ Multiple export formats for reporting  

## 🚀 Installation & Setup

### Prerequisites
- Python 3.8 or higher
- Webcam/Camera access
- pip (Python package manager)

### Installation Steps

1. **Clone the repository**
```bash
git clone <repository-url>
cd facial-attendance-system
```

2. **Install dependencies**
```bash
pip install -r requirements.txt
```

3. **Run the application**
```bash
python app.py
```

4. **Access the application**
Open your browser and navigate to: `http://localhost:5000`

## 📖 Usage Guide

### 1. Add Students
- Navigate to "Add Student" from the dashboard
- Fill in student details (name, roll, class, section, parent phone)
- Click "Save Info"
- Click "Start Capture" to capture 50 face images
- System will automatically upload images and enable completion

### 2. Train Model
- From the dashboard, click "Start Training" in the Train Model section
- Wait for the training to complete (progress bar shows status)
- Model must be trained before marking attendance

### 3. Mark Attendance
- Navigate to "Mark Attendance"
- Click "Start" to begin face recognition
- System will automatically recognize faces and mark attendance
- View recognized students in real-time on the right panel

### 4. Manage Students
- Navigate to "Manage Students"
- Search, filter, edit, or delete student records
- View individual student details and attendance history

### 5. View Records
- Navigate to "Attendance Records"
- Filter by period (All, Today, This Week, This Month)
- Export records as CSV or PDF

## 📱 SMS via Amazon SNS (Optional)

To enable SMS notifications to guardians when attendance is marked, configure the following environment variables:

```bash
export AWS_REGION="ap-south-1"
export AWS_ACCESS_KEY_ID="your-access-key"
export AWS_SECRET_ACCESS_KEY="your-secret-key"
export AWS_SNS_SENDER_ID="optional-sender-id"  # Up to 11 alphanumeric chars
export AWS_SNS_SMS_TYPE="Transactional"  # or "Promotional"
```

**IAM Permissions Required:**
- `sns:Publish`

**Note:** Ensure your AWS account is out of SNS SMS sandbox or phone numbers are verified. For India DLT/regulated regions, ensure sender ID and templates comply with local regulations.

**Quick Test:**
```python
import os
from app import send_sms
os.environ["AWS_REGION"] = "ap-south-1"
send_sms("+911234567890", "Test message from Attendance app")
```

## 🎨 UI Features

### Dashboard
- Real-time statistics cards
- Interactive attendance trend chart
- Recent activity feed
- Quick action buttons
- Model training interface

### Student Management
- Searchable student list
- Class-based filtering
- Edit student information
- View detailed student profiles
- Delete students with confirmation

### Attendance Marking
- Live video feed
- Real-time recognition status
- Confidence score display
- Session-based recognized list
- Visual feedback for all actions

### Records
- Filterable attendance records
- Multiple export formats
- Period-based views
- Clean, organized table layout

## 🌙 Dark Mode

Toggle between light and dark themes using the floating button in the bottom-right corner. Theme preference is saved in browser localStorage.

## 🔧 Configuration

### Database
The system uses SQLite3 with two main tables:
- `students`: Stores student information
- `attendance`: Stores attendance records

### Model
- Face detection: Mediapipe Face Detection
- Face recognition: RandomForest Classifier
- Image size: 32x32 grayscale embeddings
- Training: Automatic with progress tracking

## 📊 API Endpoints

- `GET /` - Dashboard
- `GET/POST /add_student` - Add new student
- `POST /upload_face` - Upload face images
- `GET /train_model` - Start model training
- `GET /train_status` - Get training status
- `GET /mark_attendance` - Attendance marking page
- `POST /recognize_face` - Recognize face from image
- `GET /attendance_record` - View attendance records
- `GET /download_csv` - Export CSV
- `GET /download_pdf` - Export PDF
- `GET /students` - List all students
- `GET /students/<id>` - Get student details
- `PUT /students/<id>` - Update student
- `DELETE /students/<id>` - Delete student
- `GET /dashboard_stats` - Get dashboard statistics
- `GET /attendance_stats` - Get attendance chart data
- `GET /manage_students` - Student management page

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📝 License

This project is open source and available under the MIT License.

## 🐛 Troubleshooting

**Camera not working:**
- Ensure browser has camera permissions
- Check if camera is being used by another application

**Model not recognizing faces:**
- Ensure model is trained with sufficient data (at least 50 images per student)
- Check lighting conditions during recognition
- Retrain model if needed

**SMS not sending:**
- Verify AWS credentials are correct
- Check IAM permissions
- Ensure phone numbers are in correct format (+country code)

## 📞 Support

For issues and questions, please open an issue on the GitHub repository.

---

Made with ❤️ for better attendance management
