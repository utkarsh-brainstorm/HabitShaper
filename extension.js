import GObject from 'gi://GObject';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';

const DATA_DIR = GLib.build_filenamev([GLib.get_user_data_dir(), 'ProductivityTracker']);
const DATA_FILE = GLib.build_filenamev([DATA_DIR, 'data.json']);
const STREAKS_FILE = GLib.build_filenamev([DATA_DIR, 'streaks.json']);
const BOX_SIZE = 14;
const BOX_MARGIN = 1;
const BORDER_RADIUS = 3;

class DataManager {
    constructor() {
        this._ensureDataDir();
        this.data = this._loadData();
        this.streaks = this._loadStreaks();
    }

    _ensureDataDir() {
        const dir = Gio.File.new_for_path(DATA_DIR);
        if (!dir.query_exists(null)) {
            dir.make_directory_with_parents(null);
        }
    }

    _loadData() {
        const file = Gio.File.new_for_path(DATA_FILE);
        if (!file.query_exists(null)) {
            return {};
        }
        try {
            const [success, contents] = file.load_contents(null);
            if (success) {
                return JSON.parse(new TextDecoder().decode(contents));
            }
        } catch (e) {
            log(`Error loading data: ${e}`);
        }
        return {};
    }

    _saveData() {
        const file = Gio.File.new_for_path(DATA_FILE);
        const contents = JSON.stringify(this.data, null, 2);
        file.replace_contents(contents, null, false, Gio.FileCreateFlags.REPLACE_DESTINATION, null);
    }

    _loadStreaks() {
        const file = Gio.File.new_for_path(STREAKS_FILE);
        if (!file.query_exists(null)) {
            return { streaks: [], history: {} };
        }
        try {
            const [success, contents] = file.load_contents(null);
            if (success) {
                return JSON.parse(new TextDecoder().decode(contents));
            }
        } catch (e) {
            log(`Error loading streaks: ${e}`);
        }
        return { streaks: [], history: {} };
    }

    _saveStreaks() {
        const file = Gio.File.new_for_path(STREAKS_FILE);
        const contents = JSON.stringify(this.streaks, null, 2);
        file.replace_contents(contents, null, false, Gio.FileCreateFlags.REPLACE_DESTINATION, null);
    }

    addStreak(name, score) {
        this.streaks.streaks.push({ name, score, id: Date.now() });
        this._saveStreaks();
    }

    deleteStreak(id) {
        this.streaks.streaks = this.streaks.streaks.filter(s => s.id !== id);
        delete this.streaks.history[id];
        this._saveStreaks();
    }

    toggleStreak(id, dateString, checked) {
        if (!this.streaks.history[dateString]) {
            this.streaks.history[dateString] = {};
        }
        this.streaks.history[dateString][id] = checked;
        this._saveStreaks();
    }

    getStreakStatus(id, dateString) {
        return this.streaks.history[dateString]?.[id] || false;
    }

    getStreakCount(id, dateString) {
        const date = new Date(dateString);
        let count = 0;
        let skipped = 0;
        let consecutiveAfterSkip = 0;
        let skipStarted = false;
        
        for (let i = 0; i < 365; i++) {
            const checkDate = new Date(date);
            checkDate.setDate(checkDate.getDate() - i);
            const checkDateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
            const status = this.getStreakStatus(id, checkDateStr);
            
            if (status) {
                if (skipStarted) {
                    consecutiveAfterSkip++;
                    if (consecutiveAfterSkip >= skipped * 2) {
                        count += skipped;
                        skipped = 0;
                        skipStarted = false;
                        consecutiveAfterSkip = 0;
                    }
                }
                count++;
            } else {
                if (count > 0 && !skipStarted) {
                    skipStarted = true;
                    consecutiveAfterSkip = 0;
                }
                if (skipStarted) {
                    skipped++;
                    if (consecutiveAfterSkip < skipped * 2) {
                        continue;
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            }
        }
        return count;
    }

    getDateString(daysOffset = 0) {
        const date = new Date();
        date.setDate(date.getDate() + daysOffset);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    getTasks(dateString) {
        return this.data[dateString] || [];
    }

    addTask(dateString, task) {
        if (!this.data[dateString]) {
            this.data[dateString] = [];
        }
        this.data[dateString].push(task);
        this._saveData();
    }

    calculateMetric(dateString) {
        const tasks = this.getTasks(dateString);
        let sum = 0;
        let validCount = 0;

        for (const task of tasks) {
            if (task.sanity === 1) {
                sum += task.score;
                validCount++;
            } else if (task.sanity === 2) {
                sum -= task.score;
                validCount++;
            }
        }

        // Add streaks to calculation
        for (const streak of this.streaks.streaks) {
            // Don't let a streak affect days before it was created
            const streakCreatedDate = new Date(streak.id).toISOString().split('T')[0];
            if (streakCreatedDate > dateString) continue;

            const checked = this.getStreakStatus(streak.id, dateString);
            if (checked) {
                sum += streak.score;
            } else if (dateString < this.getDateString()) {
                sum -= streak.score; // Only penalize past missed days
            }
            // Today's unchecked streaks don't count yet (your fix from before)
            validCount++;
    }

        if (validCount === 0) return 0;
        const avg = sum / validCount;
        return Math.max(-5, Math.min(5, avg));
    }

    metricToColor(metric) {
        const clamped = Math.max(-5, Math.min(5, metric));
        const normalized = (clamped + 5) / 10;
        const r = Math.round((1 - normalized) * 255);
        const g = Math.round(normalized * 255);
        return `rgb(${r},${g},0)`;
    }
}

const ProductivityIndicator = GObject.registerClass(
class ProductivityIndicator extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'Productivity Tracker');

        this._dataManager = new DataManager();
        this._inputState = 0;
        this._tempTask = {};
        this._selectedDate = null;
        this._streakInputDialog = null;

        this._buildPanelIndicator();
        this._buildPopup();

        this.menu.connect('open-state-changed', (menu, open) => {
            if (open) {
                this._selectedDate = this._dataManager.getDateString();
                this._refreshUI();
                GLib.timeout_add(GLib.PRIORITY_DEFAULT, 50, () => {
                    this._entry.grab_key_focus();
                    return GLib.SOURCE_REMOVE;
                });
            }
        });
    }

    _buildPanelIndicator() {
        const containerBox = new St.BoxLayout({
            vertical: false,
            x_expand: false,
            y_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
            style_class: 'panel-status-menu-box'
        });
        
        this._dayBoxes = [];
        for (let i = 0; i < 7; i++) {
            const boxContainer = new St.Widget({
                layout_manager: new Clutter.BinLayout(),
                x_expand: false,
                y_expand: false,
                height: BOX_SIZE,
                width: BOX_SIZE,
                style: `margin-right: ${BOX_MARGIN}px;`
            });

            const dayBox = new St.Widget({
                height: BOX_SIZE,
                width: BOX_SIZE,
                style: `border-radius: ${BORDER_RADIUS}px; background-color: rgba(127,127,127,0.3);`
            });

            boxContainer.add_child(dayBox);
            this._dayBoxes.push(dayBox);
            containerBox.add_child(boxContainer);
        }

        this.add_child(containerBox);
        this._updatePanelColors();
    }

    _updatePanelColors() {
        for (let i = 0; i < 7; i++) {
            const dateString = this._dataManager.getDateString(-i);
            const metric = this._dataManager.calculateMetric(dateString);
            const color = this._dataManager.metricToColor(metric);
            this._dayBoxes[i].set_style(`border-radius: ${BORDER_RADIUS}px; background-color: ${color};`);
        }
    }

    _buildPopup() {
        const mainBox = new St.BoxLayout({ 
            vertical: true, 
            style_class: 'productivity-popup-content'
        });

        // Calendar section
        this._calendar = new St.BoxLayout({ 
            vertical: true, 
            style_class: 'productivity-calendar-box'
        });
        this._buildCalendar();
        mainBox.add_child(this._calendar);

        // Separator
        const separator1 = new St.Widget({ style_class: 'productivity-separator' });
        mainBox.add_child(separator1);

        // Streaks section
        const streaksContainer = new St.BoxLayout({
            vertical: true,
            style_class: 'productivity-streaks-container'
        });

        const streaksHeader = new St.BoxLayout({ style_class: 'productivity-streaks-header' });
        const streaksLabel = new St.Label({
            text: 'Streaks',
            style_class: 'productivity-streaks-title',
            x_expand: true
        });
        streaksHeader.add_child(streaksLabel);

        const addStreakBtn = new St.Button({
            label: '+',
            style_class: 'productivity-add-streak-btn'
        });
        addStreakBtn.connect('clicked', () => this._showStreakDialog());
        streaksHeader.add_child(addStreakBtn);

        streaksContainer.add_child(streaksHeader);

        this._streaksList = new St.BoxLayout({ 
            vertical: true,
            style_class: 'productivity-streaks-list'
        });
        streaksContainer.add_child(this._streaksList);

        mainBox.add_child(streaksContainer);

        // Separator
        const separator2 = new St.Widget({ style_class: 'productivity-separator' });
        mainBox.add_child(separator2);

        // Task list section
        const taskListContainer = new St.BoxLayout({
            vertical: true,
            style_class: 'productivity-tasklist-container'
        });

        this._dateLabel = new St.Label({
            text: 'Today\'s Sins',
            style_class: 'productivity-date-label'
        });
        taskListContainer.add_child(this._dateLabel);

        const scrollView = new St.ScrollView({ 
            style_class: 'productivity-scroll',
            hscrollbar_policy: St.PolicyType.NEVER
        });
        this._taskList = new St.BoxLayout({ 
            vertical: true
        });
        scrollView.add_child(this._taskList);
        taskListContainer.add_child(scrollView);

        mainBox.add_child(taskListContainer);

        // Separator
        const separator3 = new St.Widget({ style_class: 'productivity-separator' });
        mainBox.add_child(separator3);

        // Entry section
        const entryBox = new St.BoxLayout({
            vertical: true,
            style_class: 'productivity-entry-box'
        });

        this._stateLabel = new St.Label({
            text: 'Step 1: Enter task title',
            style_class: 'productivity-state-label'
        });
        entryBox.add_child(this._stateLabel);

        this._entry = new St.Entry({
            style_class: 'productivity-entry',
            hint_text: 'Task title...',
            can_focus: true,
            track_hover: true
        });

        this._entry.clutter_text.connect('activate', () => this._handleInput());
        entryBox.add_child(this._entry);

        // Quick buttons for sanity/score
        this._buttonBox = new St.BoxLayout({
            style_class: 'productivity-button-row',
            visible: false
        });
        entryBox.add_child(this._buttonBox);

        mainBox.add_child(entryBox);

        // Metric display
        this._metricLabel = new St.Label({
            text: '',
            style_class: 'productivity-metric-label'
        });
        mainBox.add_child(this._metricLabel);

        const menuItem = new PopupMenu.PopupBaseMenuItem({ reactive: false });
        menuItem.add_child(mainBox);
        this.menu.addMenuItem(menuItem);
    }

    _showStreakDialog() {
        if (this._streakInputDialog) return;

        const dialog = new St.BoxLayout({
            vertical: true,
            style_class: 'productivity-streak-dialog'
        });

        const nameEntry = new St.Entry({
            style_class: 'productivity-entry',
            hint_text: 'Streak name...',
            can_focus: true
        });
        dialog.add_child(nameEntry);

        const scoreEntry = new St.Entry({
            style_class: 'productivity-entry',
            hint_text: 'Score (can be > 5)...',
            can_focus: true
        });
        dialog.add_child(scoreEntry);

        const btnBox = new St.BoxLayout({ style_class: 'productivity-button-row' });
        
        const addBtn = new St.Button({
            label: 'Add',
            style_class: 'productivity-btn',
            x_expand: true
        });
        addBtn.connect('clicked', () => {
            const name = nameEntry.get_text().trim();
            const score = parseInt(scoreEntry.get_text());
            if (name && !isNaN(score)) {
                this._dataManager.addStreak(name, score);
                this._closeStreakDialog();
                this._refreshUI();
            }
        });
        btnBox.add_child(addBtn);

        const cancelBtn = new St.Button({
            label: 'Cancel',
            style_class: 'productivity-btn',
            x_expand: true
        });
        cancelBtn.connect('clicked', () => this._closeStreakDialog());
        btnBox.add_child(cancelBtn);

        dialog.add_child(btnBox);

        this._streakInputDialog = dialog;
        this._streaksList.add_child(dialog);
        
        GLib.timeout_add(GLib.PRIORITY_DEFAULT, 50, () => {
            nameEntry.grab_key_focus();
            return GLib.SOURCE_REMOVE;
        });
    }

    _closeStreakDialog() {
        if (this._streakInputDialog) {
            this._streakInputDialog.destroy();
            this._streakInputDialog = null;
        }
    }

    _buildCalendar() {
        this._calendar.destroy_all_children();

        const today = new Date();
        const todayString = this._dataManager.getDateString();
        const year = today.getFullYear();
        const month = today.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDay = firstDay.getDay();

        // Header
        const headerBox = new St.BoxLayout({ style_class: 'productivity-cal-header' });
        const monthLabel = new St.Label({
            text: `${firstDay.toLocaleString('default', { month: 'long' })} ${year}`,
            style_class: 'productivity-cal-month-label',
            x_expand: true
        });
        headerBox.add_child(monthLabel);
        this._calendar.add_child(headerBox);

        // Day of week headers
        const daysHeader = new St.BoxLayout();
        ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].forEach(day => {
            const label = new St.Label({ 
                text: day, 
                style_class: 'productivity-cal-dow'
            });
            daysHeader.add_child(label);
        });
        this._calendar.add_child(daysHeader);

        // Calendar grid
        let weekBox = new St.BoxLayout();
        for (let i = 0; i < startDay; i++) {
            weekBox.add_child(new St.Bin({ style: 'width: 46px; height: 46px;' }));
        }

        for (let day = 1; day <= lastDay.getDate(); day++) {
            const date = new Date(year, month, day);
            const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const metric = this._dataManager.calculateMetric(dateString);
            const color = this._dataManager.metricToColor(metric);

            const isToday = dateString === todayString;
            const isSelected = dateString === this._selectedDate;
            
            let borderStyle = '1px solid rgba(81, 81, 81, 0.45)';
            if (isSelected || isToday) {
                borderStyle = '3px solid rgba(127, 127, 127, 0.8)';
            }

            const dayBox = new St.Bin({
                style_class: 'productivity-cal-day',
                style: `background-color: ${color}; border: ${borderStyle};`,
                reactive: true
            });

            const dayLabel = new St.Label({
                text: `${day}`,
                style_class: 'productivity-cal-day-label',
                style: isToday ? 'font-weight: bold;' : '',
                x_align: Clutter.ActorAlign.CENTER,
                y_align: Clutter.ActorAlign.CENTER
            });
            dayBox.set_child(dayLabel);
            
            dayBox.connect('button-press-event', () => {
                this._selectedDate = dateString;
                this._refreshUI();
                return Clutter.EVENT_STOP;
            });

            weekBox.add_child(dayBox);

            if ((startDay + day) % 7 === 0) {
                this._calendar.add_child(weekBox);
                weekBox = new St.BoxLayout();
            }
        }

        if (weekBox.get_n_children() > 0) {
            this._calendar.add_child(weekBox);
        }
    }

    _handleInput() {
        const text = this._entry.get_text().trim();
        if (!text) return;

        const today = this._dataManager.getDateString();
        if (this._selectedDate !== today) {
            this._entry.set_text('');
            return;
        }

        if (this._inputState === 0) {
            this._tempTask.title = text;
            this._entry.set_text('');
            this._entry.set_hint_text('1=Good, 2=Bad, 3=Neutral');
            this._stateLabel.set_text('Step 2: Enter sanity (1/2/3)');
            this._inputState = 1;
            this._showSanityButtons();
        } else if (this._inputState === 1) {
            const sanity = parseInt(text);
            if (sanity >= 1 && sanity <= 3) {
                this._tempTask.sanity = sanity;
                this._entry.set_text('');
                this._entry.set_hint_text('Score 1-5');
                this._stateLabel.set_text('Step 3: Enter score (1-5)');
                this._inputState = 2;
                this._showScoreButtons();
            } else {
                this._entry.set_text('');
            }
        } else if (this._inputState === 2) {
            const score = parseInt(text);
            if (score >= 1 && score <= 5) {
                this._tempTask.score = score;
                this._dataManager.addTask(today, this._tempTask);
                this._resetInput();
                this._refreshUI();
            } else {
                this._entry.set_text('');
            }
        }
    }

    _showSanityButtons() {
        const today = this._dataManager.getDateString();
        if (this._selectedDate !== today) return;

        this._buttonBox.destroy_all_children();
        this._buttonBox.visible = true;

        const options = [
            { label: '😊 Good', value: 1 },
            { label: '😞 Bad', value: 2 },
            { label: '😐 Neutral', value: 3 }
        ];

        options.forEach(opt => {
            const btn = new St.Button({
                label: opt.label,
                style_class: 'productivity-btn',
                x_expand: true
            });
            btn.connect('clicked', () => {
                this._tempTask.sanity = opt.value;
                this._entry.set_text('');
                this._entry.set_hint_text('Score 1-5');
                this._stateLabel.set_text('Step 3: Enter score (1-5)');
                this._inputState = 2;
                this._showScoreButtons();
            });
            this._buttonBox.add_child(btn);
        });
    }

    _showScoreButtons() {
        const today = this._dataManager.getDateString();
        if (this._selectedDate !== today) return;

        this._buttonBox.destroy_all_children();
        this._buttonBox.visible = true;

        for (let i = 1; i <= 5; i++) {
            const btn = new St.Button({
                label: `${i}`,
                style_class: 'productivity-btn',
                x_expand: true
            });
            const score = i;
            btn.connect('clicked', () => {
                this._tempTask.score = score;
                this._dataManager.addTask(today, this._tempTask);
                this._resetInput();
                this._refreshUI();
            });
            this._buttonBox.add_child(btn);
        }
    }

    _resetInput() {
        this._tempTask = {};
        this._entry.set_text('');
        this._entry.set_hint_text('Task title...');
        this._stateLabel.set_text('Step 1: Enter task title');
        this._inputState = 0;
        this._buttonBox.visible = false;
        this._buttonBox.destroy_all_children();
    }

    _refreshUI() {
        this._updatePanelColors();
        this._buildCalendar();
        this._updateStreaksList();
        this._updateTaskList();
        this._updateMetricDisplay();
    }

    _updateStreaksList() {
        this._streaksList.destroy_all_children();
        this._streakInputDialog = null;
        const today = this._dataManager.getDateString();
        const isToday = this._selectedDate === today;

        for (const streak of this._dataManager.streaks.streaks) {
            const streakBox = new St.BoxLayout({
                style_class: 'productivity-streak-row',
                reactive: true
            });

            const checkbox = new St.Button({
                style_class: 'productivity-streak-checkbox',
                can_focus: true,
                reactive: isToday
            });
            
            const checked = this._dataManager.getStreakStatus(streak.id, this._selectedDate);
            checkbox.set_child(new St.Label({ 
                text: checked ? '☑' : '☐',
                style_class: 'productivity-streak-checkbox-label'
            }));
            
            if (isToday) {
                checkbox.connect('clicked', () => {
                    const newChecked = !this._dataManager.getStreakStatus(streak.id, this._selectedDate);
                    this._dataManager.toggleStreak(streak.id, this._selectedDate, newChecked);
                    this._refreshUI();
                });
            }
            
            streakBox.add_child(checkbox);

            const nameLabel = new St.Label({
                text: `${streak.name} (${streak.score})`,
                style_class: 'productivity-streak-name',
                x_expand: true
            });
            streakBox.add_child(nameLabel);

            const count = this._dataManager.getStreakCount(streak.id, this._selectedDate);
            const fireCount = Math.min(count, 7);
            const fireEmojis = '🔥'.repeat(fireCount);
            const extraDays = count > 7 ? ` +${count - 7}` : '';
            
            const streakLabel = new St.Label({
                text: fireEmojis + extraDays,
                style_class: 'productivity-streak-fire'
            });
            streakBox.add_child(streakLabel);

//            const deleteButton = new St.Button({
//                style_class: 'productivity-delete-button',
//                child: new St.Label({ text: '✕' }),
//                can_focus: true
//            });
//            deleteButton.connect('clicked', () => {
//               this._dataManager.deleteStreak(streak.id);
//                this._refreshUI();
//           });
//            streakBox.add_child(deleteButton);
//
            this._streaksList.add_child(streakBox);
        }
    }

    _updateTaskList() {
        this._taskList.destroy_all_children();
        const today = this._dataManager.getDateString();
        const isToday = this._selectedDate === today;
        
        const selectedDate = new Date(this._selectedDate);
        const dateText = isToday ? 'Today\'s Tasks' : 
                        `Tasks for ${selectedDate.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`;
        this._dateLabel.set_text(dateText);

        const tasks = this._dataManager.getTasks(this._selectedDate);

        if (tasks.length === 0) {
            const emptyLabel = new St.Label({
                text: isToday ? 'No tasks yet today' : 'No tasks for this day',
                style_class: 'productivity-empty-label'
            });
            this._taskList.add_child(emptyLabel);
            return;
        }

        tasks.forEach((task, index) => {
            const taskBox = new St.BoxLayout({ 
                style_class: 'productivity-task-row',
                reactive: true
            });
            
            const titleLabel = new St.Label({
                text: task.title,
                style_class: 'productivity-task-title',
                x_expand: true
            });
            taskBox.add_child(titleLabel);

            const sanityText = task.sanity === 1 ? 'Good' : task.sanity === 2 ? 'Bad' : 'Neutral';
            const sanityClass = task.sanity === 1 ? 'productivity-task-sanity-good' : 
                               task.sanity === 2 ? 'productivity-task-sanity-bad' : 
                               'productivity-task-sanity-neutral';
            
            const sanityLabel = new St.Label({
                text: sanityText,
                style_class: `productivity-task-meta ${sanityClass}`
            });
            taskBox.add_child(sanityLabel);

            const scoreLabel = new St.Label({
                text: `★${task.score}`,
                style_class: 'productivity-task-meta'
            });
            taskBox.add_child(scoreLabel);

            this._taskList.add_child(taskBox);
        });
    }

    _updateMetricDisplay() {
        const metric = this._dataManager.calculateMetric(this._selectedDate);
        const tasks = this._dataManager.getTasks(this._selectedDate);
        const streaks = this._dataManager.streaks.streaks;
        const today = this._dataManager.getDateString();
        const isToday = this._selectedDate === today;
        
        if (tasks.length > 0 || streaks.length > 0) {
            const dayText = isToday ? 'Today\'s' : 'Day\'s';
            const parts = [];
            if (tasks.length > 0) parts.push(`${tasks.length} tasks`);
            if (streaks.length > 0) parts.push(`${streaks.length} streaks`);
            this._metricLabel.set_text(`${dayText} metric: ${metric.toFixed(2)} (${parts.join(', ')})`);
        } else {
            this._metricLabel.set_text('');
        }
    }

    destroy() {
        super.destroy();
    }
});

export default class ProductivityTrackerExtension {
    constructor() {
        this._indicator = null;
    }

    enable() {
        this._indicator = new ProductivityIndicator();
        Main.panel.addToStatusArea('productivity-tracker', this._indicator);
    }

    disable() {
        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
    }
}
