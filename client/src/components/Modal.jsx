import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// A pop-up window, built on shadcn/ui's Dialog.
//   <Modal open={showCancel} onClose={() => setShowCancel(false)}
//          title="Cancel this request?" description="This can't be undone."
//          footer={<Button>Yes</Button>}>
//     ...form fields...
//   </Modal>
// The Dialog already handles: dark background, Esc key, clicking outside,
// keeping keyboard focus inside the window, and the X close button.
export default function Modal({ open, onClose, title, description, icon, footer, children }) {
  return (
    // onOpenChange(false) is called on Esc, outside click and the X button
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent>
        <DialogHeader>
          {icon && <div className="mb-2">{icon}</div>}
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        {children}

        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
