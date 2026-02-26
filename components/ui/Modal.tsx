import { Modal as RNModal, ModalProps as RNModalProps, StyleSheet, View } from 'react-native';

interface ModalProps extends RNModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function Modal({ visible, onClose, children, ...props }: ModalProps) {
  return (
    <RNModal visible={visible} transparent animationType="fade" onRequestClose={onClose} {...props}>
      <View style={styles.overlay}>
        <View style={styles.content}>{children}</View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 400,
  },
});
