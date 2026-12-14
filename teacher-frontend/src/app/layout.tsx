'use client';
import { ThemeProvider, createTheme } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { ReactQueryProvider, ReactHotToastProvider } from 'providers';
import "./globals.css";

// Montserrat is loaded via a <link> in <head> (next/font/google fails to build with Google's current font URLs)
const montserrat = { style: { fontFamily: "'Montserrat', sans-serif" } };

const theme = createTheme({
  typography: {
    fontFamily: montserrat.style.fontFamily,
    h1: { fontFamily: montserrat.style.fontFamily },
    h2: { fontFamily: montserrat.style.fontFamily },
    h3: { fontFamily: montserrat.style.fontFamily },
    h4: { fontFamily: montserrat.style.fontFamily },
    h5: { fontFamily: montserrat.style.fontFamily },
    h6: { fontFamily: montserrat.style.fontFamily },
  },
  palette: {
    mode: 'light',
    primary: {
      main: "#1a73e8",      // academic blue
      light: "#1a73e888",
    },
    secondary: {
      main: "#6c757d",
      light: "#6c757d88",
    },
    success: {
      main: "#4caf50",
      light: "#4caf5088",
    },
    error: {
      main: "#f44336",
      light: "#f4433688",
    },
    warning: {
      main: "#ff9800",
      light: "#ff980088",
    },
    info: {
      main: "#2196f3",
      light: "#2196f388",
    },
    background: {
      default: "#f5f7fa",
      paper: "#ffffff",
    },
    text: {
      primary: "#1c1c1c",
      secondary: "#555",
    },
    divider: "#e0e0e0",
  },
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
        <title>Exam Duty Finder | Allotment System</title>
        <meta name="description" content="Find your examination duty assignment quickly and easily. Enter your name to see your allotted duty shift, slot and date." />
      </head>
      <body>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <ReactHotToastProvider>
              <ReactQueryProvider>
                {children}
              </ReactQueryProvider>
            </ReactHotToastProvider>
          </LocalizationProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
