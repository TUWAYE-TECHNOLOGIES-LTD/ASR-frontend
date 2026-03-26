import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useLang } from "../../contexts/LanguageContext";

const t_static = {
  EN: { title: "Logout", subtitle: "Are you sure you want to logout?", btn: "Logout" },
  LG: { title: "Fuluma", subtitle: "Oli mukakafu nti oyagala okufuluma?", btn: "Fuluma" },
};

export default function LogoutScreen() {
  const router = useRouter();
  const { lang, setLang } = useLang();
  const s = t_static[lang];

  const handleLogout = () => {
    setLang("EN"); // reset language on logout
    router.replace("/(auth)" as any);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{s.title}</Text>
      <Text style={styles.subtitle}>{s.subtitle}</Text>
      <TouchableOpacity style={styles.button} onPress={handleLogout}>
        <Text style={styles.buttonText}>{s.btn}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F5F9FC", padding: 20 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 10 },
  subtitle: { fontSize: 16, color: "#666", marginBottom: 30 },
  button: { backgroundColor: "#E91E63", paddingHorizontal: 40, paddingVertical: 15, borderRadius: 10 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
