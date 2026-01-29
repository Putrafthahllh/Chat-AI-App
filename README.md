# App-Chat-Ai 🤖

A modern AI-powered chat application built with React Native and Expo. This project features a sleek UI, real-time-like messaging experience, profile management, and light/dark theme support.

## 🚀 Features

- **AI-Powered Chat**: Engage in conversations with an intuitive chat interface.
- **Dynamic Themes**: Switch between Light and Dark modes seamlessly.
- **Profile Management**: Customize your user profile.
- **Sleek Navigation**: Built with React Navigation for a smooth user experience.
- **Responsive Components**: Tailored for both Android and iOS.

## 🛠️ Tech Stack

- **Framework**: [Expo](https://expo.dev/) (React Native)
- **Navigation**: [React Navigation](https://reactnavigation.org/)
- **UI Components**: Custom Vanilla CSS-in-JS (StyleSheet)
- **Icons**: Expo Vector Icons

## 🏁 Getting Started

Follow these steps to get the project up and running on your local machine.

### Prerequisites

Make sure you have the following installed:
- [Node.js](https://nodejs.org/) (LTS recommended)
- [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
- [Expo Go](https://expo.dev/expo-go) app on your mobile device (to test on physical hardware)

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd App-Chat-Ai
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the Project

You can start the development server using the following commands:

- **Start Metro Bundler**:
  ```bash
  npm start
  ```

- **Run on Android Emulator/Device**:
  ```bash
  npm run android
  ```

- **Run on iOS Simulator/Device**:
  ```bash
  npm run ios
  ```

- **Run on Web**:
  ```bash
  npm run web
  ```

Once the server is running, you can open the app in **Expo Go** by scanning the QR code displayed in your terminal.

## 📁 Project Structure

```bash
├── assets/         # Static assets like images and fonts
├── src/
│   ├── components/ # Reusable UI components (MessageBubble, etc.)
│   ├── context/    # React Context providers (ThemeContext)
│   ├── data/       # Mock data and constants
│   ├── navigation/ # Navigation configurations
│   ├── screens/    # Main application screens (Chat, Profile, etc.)
│   └── theme/      # Style constants and theme definitions
├── App.js          # Main entry point
└── app.json        # Expo configuration
```

## 📄 License

This project is for educational purposes as part of the ASHARITECH project.
