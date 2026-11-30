import { registerRootComponent } from "expo";
import { LogBox } from "react-native";
import App from "./App";

// Suppress LogBox warning bar: it overlays the footer and eats taps on device.
LogBox.ignoreAllLogs(true);

registerRootComponent(App);
