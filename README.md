# Video-Streaming-Platform

A full-stack video streaming platform built using **Node.js**, **Express**, **Cloudinary**, **MongoDB**, **React**, and a **queue-based background processing system**.  
This project demonstrates an end-to-end pipeline for **video upload, asynchronous video conversion to HLS (.m3u8) and DASH**, **adaptive bitrate streaming**, and **cross-platform video playback**.

---

## 🚀 Features

- Upload video/audio files from client to backend
- **Queue-based video processing** for heavy tasks (non-blocking)
- Convert videos to **HLS (.m3u8)** format with adaptive bitrate
- Convert videos to **DASH (MPD)** format with multiple quality levels
- **Multi-quality streaming** (360p, 720p, 1080p, 4K)
- Background workers for asynchronous media processing
- Store processed video URLs and metadata in **MongoDB**
- Stream videos using **HTML5 video player** with adaptive playback
- Cloud-based video storage and delivery using **Cloudinary**
- Rate limiting and authentication middleware
- Scalable architecture suitable for OTT & media platforms

---

## 🗂️ Project Structure

```bash
├── config/               # Configuration files (DB, Redis, Environment)
├── controllers/          # Request handlers for routes
├── middlewares/          # Auth, Rate Limiting, File Upload
├── models/              # MongoDB schemas (User, Video)
├── queues/              # BullMQ job definitions
├── workers/             # Background workers for video processing
├── routes/              # API endpoints
├── services/            # Business logic (HLS, DASH conversion)
├── app.js               # Express app setup
├── server.js            # Server entry point
├── package.json         # Dependencies
└── README.md            # This file
```


---

## 🛠️ Tech Stack

- **Node.js & Express.js** – Backend APIs and routing
- **BullMQ (Queue System)** – Background job processing for video conversion
- **Cloudinary** – Media storage, transcoding, and CDN delivery
- **MongoDB** – Store video metadata and streaming URLs
- **React.js** – Frontend UI and video player
- **HTML5 Video Player** – Native media playback
- **HLS (HTTP Live Streaming)** – Adaptive bitrate streaming (.m3u8)
- **DASH (Dynamic Adaptive Streaming over HTTP)** – Multi-format support (.mpd)
- **FFmpeg** – Video codec and format conversion
- **Redis** – Queue management and caching

---

## ⚙️ Why Queue System?

Video processing is a **CPU-intensive and time-consuming task**.  
To avoid blocking API requests, this project uses a **queue system**:

- Upload request responds quickly
- Video conversion runs **asynchronously**
- Workers handle HLS generation in the background
- Improves scalability and reliability

---

## 🔄 How It Works

1. **User uploads a video file** from the client
2. **Backend validates and pushes a job to the queue** (BullMQ/Redis)
3. **Background worker picks up the job** and processes the video
4. **Video is converted to HLS (.m3u8) and DASH (.mpd)** with multiple quality levels
5. **Multiple bitrate streams** are generated (360p, 720p, 1080p)
6. **Converted files are uploaded to Cloudinary** for storage and delivery
7. **Video metadata and streaming URLs** are saved in MongoDB
8. **Frontend fetches HLS/DASH URL** and streams via HTML5 player
9. **Adaptive playback** automatically adjusts quality based on connection speed

---

## 🧪 Getting Started

### Prerequisites

- Node.js (v14+)
- MongoDB
- Cloudinary account
- Redis (for queue management)

---

### Installation

```bash
git clone https://github.com/shubhamgupta-oss/video-streaming-platform.git
cd video-streaming-platform
npm install
```

### Create a .env file:

```bash
PORT=5000
MONGODB_URI=your_mongodb_connection_string

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

REDIS_HOST=localhost
REDIS_PORT=6379
```

---

## 📹 Video Conversion Services

### HLS Conversion
**Basic HLS Format**
- Single quality stream
- M3U8 manifest format
- Sequential segment generation

**Adaptive HLS (Multi-Quality)**
- 360p, 720p, 1080p streams
- Master playlist with quality options
- Automatic quality switching based on bandwidth

### DASH Conversion
- Dynamic Adaptive Streaming over HTTP
- MPD (Media Presentation Description) format
- Multiple quality representations
- Smooth playback with quality adaptation

---

## 🎬 API Endpoints

### Authentication Routes
- `POST /auth/register` – Register new user
- `POST /auth/login` – User login
- `POST /auth/logout` – User logout

### Video Routes
- `GET /videos` – Get all videos
- `GET /videos/:id` – Get video details
- `DELETE /videos/:id` – Delete video

### Upload Routes
- `POST /upload` – Upload video file
- `GET /upload/status/:jobId` – Check conversion status

---

## 🔐 Security Features

- **JWT Authentication** – Secure user sessions
- **Rate Limiting** – Prevent API abuse
- **Input Validation** – Sanitize user inputs
- **CORS** – Cross-origin resource sharing configured

---

## 💡 Use Cases

- **OTT Platforms** – Netflix, YouTube-like services
- **Media Streaming Applications** – Live and on-demand video delivery
- **Educational Platforms** – Course video hosting and streaming
- **Social Media Apps** – User-generated video content
- **Enterprise Video** – Internal training and communication
- **SaaS Video Products** – Video-based software services
- **Large File Processing** – Queue-based job processing systems

---

## 📊 Performance Considerations

- **Non-blocking uploads** – API doesn't wait for video processing
- **Scalable worker processes** – Add more workers for higher throughput
- **CDN delivery** – Cloudinary handles edge caching
- **Adaptive bitrate** – Reduces bandwidth usage by ~60%
- **Redis caching** – Fast job queue management

---

## 🤝 Contributing

Contributions are welcome! Feel free to fork and submit pull requests.

---

## 📄 License

This project is open source and available under the MIT License.

---

## 📞 Support

For issues or questions, please open a GitHub issue or contact the maintainers.
