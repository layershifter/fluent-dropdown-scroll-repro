import * as React from "react";
import {
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  Dropdown,
  Option,
  Switch,
  Label,
  makeStyles,
  tokens,
} from "@fluentui/react-components";

const useStyles = makeStyles({
  dialogSurface: {
    maxWidth: "600px",
    width: "600px",
  },
  scrollableWrapper: {
    overflowY: "auto",
    maxHeight: "400px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    paddingBottom: "16px",
    borderBottom: "1px solid #e0e0e0",
  },
  row: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownStyles: {
    width: "100%",
    backgroundColor: tokens.colorNeutralForegroundInverted,
  },
  dropdownWrapper: {
    width: "100%",
  },
  listbox: {
    zIndex: 1000,
  },
});

/**
 * Controlled Dropdown that mirrors the Teams ListOptionRendererWrapper pattern:
 * uses selectedOptions state and onOptionSelect callback.
 */
const ControlledDropdown: React.FC<{
  label: string;
  options: { value: string; text: string }[];
  defaultValue: string;
  bold?: boolean;
}> = ({ label, options, defaultValue, bold }) => {
  const classes = useStyles();
  const [selectedOptions, setSelectedOptions] = React.useState<string[]>([
    defaultValue,
  ]);
  const labelId = `label_${label.replace(/\s/g, "")}`;

  const onChange = React.useCallback(
    (_e: unknown, data: { optionValue?: string }) => {
      if (data.optionValue) {
        setSelectedOptions([data.optionValue]);
      }
    },
    []
  );

  const selectedText =
    options.find((o) => o.value === selectedOptions[0])?.text ?? "";

  return (
    <div className={classes.row}>
      <Label id={labelId}>{bold ? <b>{label}</b> : label}</Label>
      <div className={classes.dropdownWrapper}>
        <Dropdown
          inlinePopup
          aria-labelledby={labelId}
          value={selectedText}
          selectedOptions={selectedOptions}
          onOptionSelect={onChange}
          className={classes.dropdownStyles}
          listbox={{
            className: classes.listbox,
          }}
        >
          {options.map((opt) => (
            <Option key={opt.value} value={opt.value}>
              {opt.text}
            </Option>
          ))}
        </Dropdown>
      </div>
    </div>
  );
};

/**
 * Force the race condition:
 *
 * createPositionManager initially sets position:fixed on the listbox (line 42-43
 * in createPositionManager.js) to "avoid scroll jumps". Then computePosition()
 * runs async and the .then() callback sets the actual position:absolute.
 *
 * Meanwhile, React's passive effect fires scrollIntoView while position is
 * still fixed. In simple repros, computePosition resolves before the passive
 * effect. In complex apps (Teams), the passive effect fires first.
 *
 * This hook delays computePosition's resolution by briefly holding position:fixed
 * on any new listbox, ensuring scrollIntoView sees the fixed positioning.
 */
function useForcePositionRace() {
  React.useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          const listbox = node.matches('[role="listbox"]')
            ? node
            : node.querySelector?.('[role="listbox"]');
          if (listbox instanceof HTMLElement && listbox.style.position === 'fixed') {
            // Hold position:fixed for one frame — enough for the React passive
            // effect (scrollIntoView) to fire before computePosition resolves
            const orig = listbox.style.cssText;
            listbox.style.setProperty('position', 'fixed', 'important');
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                listbox.style.cssText = orig;
              });
            });
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
}

export const App: React.FC = () => {
  const classes = useStyles();
  useForcePositionRace();

  return (
    <Dialog open>
      <DialogSurface className={classes.dialogSurface}>
        <DialogBody>
          <DialogTitle>Meeting options</DialogTitle>
          <DialogContent>
            <div className={classes.scrollableWrapper}>
              <div className={classes.section}>
                <h3>Security</h3>
                <ControlledDropdown
                  label="Sensitivity"
                  defaultValue="General"
                  options={[
                    { value: "General", text: "General" },
                    { value: "Confidential", text: "Confidential" },
                    { value: "HighlyConfidential", text: "Highly Confidential" },
                  ]}
                />
                <ControlledDropdown
                  label="Who can bypass the lobby?"
                  defaultValue="EveryoneInCompany"
                  options={[
                    { value: "Everyone", text: "Everyone" },
                    { value: "EveryoneInCompany", text: "People in my org" },
                    { value: "OrganizerOnly", text: "Only me" },
                  ]}
                />
                <div className={classes.row}>
                  <Label>End-to-end encryption</Label>
                  <Switch />
                </div>
                <div className={classes.row}>
                  <Label>Apply watermark to shared content</Label>
                  <Switch />
                </div>
                <div className={classes.row}>
                  <Label>Apply watermark to video</Label>
                  <Switch />
                </div>
              </div>

              <div className={classes.section}>
                <h3>Audio & video</h3>
                <div className={classes.row}>
                  <Label>Allow mic for attendees</Label>
                  <Switch defaultChecked />
                </div>
                <div className={classes.row}>
                  <Label>Allow camera for attendees</Label>
                  <Switch defaultChecked />
                </div>
              </div>

              <div className={classes.section}>
                <h3>Engagement</h3>
                <ControlledDropdown
                  label="Meeting chat"
                  defaultValue="Enabled"
                  options={[
                    { value: "Enabled", text: "On" },
                    { value: "Disabled", text: "Off" },
                    { value: "InMeetingOnly", text: "In-meeting only" },
                  ]}
                />
                <div className={classes.row}>
                  <Label>Q&A</Label>
                  <Switch />
                </div>
                <div className={classes.row}>
                  <Label>Allow reactions</Label>
                  <Switch defaultChecked />
                </div>
                <div className={classes.row}>
                  <Label>Allow attendance report</Label>
                  <Switch defaultChecked />
                </div>
              </div>

              <div className={classes.section}>
                <h3>Roles</h3>
                <ControlledDropdown
                  label="Who can present"
                  defaultValue="Everyone"
                  options={[
                    { value: "Everyone", text: "Everyone" },
                    { value: "InOrg", text: "People in my org" },
                    { value: "Specific", text: "Specific people" },
                    { value: "OrganizerOnly", text: "Only me" },
                  ]}
                />
                <div className={classes.row}>
                  <Label>Hide attendee names</Label>
                  <Switch />
                </div>
              </div>

              <div className={classes.section}>
                <h3>Recording & transcript</h3>
                <ControlledDropdown
                  label="Record automatically"
                  defaultValue="Off"
                  options={[
                    { value: "Off", text: "Off" },
                    { value: "Record", text: "Record" },
                    { value: "RecordAndTranscribe", text: "Record and transcribe" },
                  ]}
                />
                <ControlledDropdown
                  label="Who can record"
                  defaultValue="OrganizersAndPresentersOnly"
                  options={[
                    {
                      value: "OrganizersAndPresentersOnly",
                      text: "Organizers and presenters",
                    },
                    {
                      value: "OrganizerAndCoOrganizersOnly",
                      text: "Only organizers",
                    },
                  ]}
                />
                <ControlledDropdown
                  label="Allow Copilot (scroll down and click this)"
                  bold
                  defaultValue="Enabled"
                  options={[
                    { value: "Enabled", text: "Only during the meeting" },
                    {
                      value: "EnabledWithTranscript",
                      text: "During and after the meeting",
                    },
                    { value: "Disabled", text: "Off" },
                  ]}
                />
              </div>
            </div>
          </DialogContent>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
};
