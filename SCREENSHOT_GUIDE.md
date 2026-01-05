# How to Update Screenshots

## Quick Steps to Add Your New Dashboard Screenshot

### 1. Take Screenshots of Your New UI

Run your application and take screenshots of:
- **Dashboard** (main page with stats and charts)
- **Add Student** page
- **Mark Attendance** page
- **Manage Students** page
- **Attendance Records** page

### 2. Save Screenshots

Save your screenshots in the `static/images/` folder with these names:
- `dashboard-preview.png` - Main dashboard
- `add-student-preview.png` - Add student page
- `mark-attendance-preview.png` - Mark attendance page
- `manage-students-preview.png` - Manage students page
- `records-preview.png` - Attendance records page

### 3. Update README.md

The README is already configured to show `static/images/dashboard-preview.png`

You can add more screenshots by editing README.md and adding:

```markdown
## Screenshots

### Dashboard
![Dashboard](static/images/dashboard-preview.png)

### Student Management
![Manage Students](static/images/manage-students-preview.png)

### Mark Attendance
![Mark Attendance](static/images/mark-attendance-preview.png)

### Add Student
![Add Student](static/images/add-student-preview.png)

### Attendance Records
![Records](static/images/records-preview.png)
```

### 4. Commit and Push

After adding screenshots:

```bash
git add static/images/*.png
git add README.md
git commit -m "Add new UI screenshots"
git push
```

## Tips for Good Screenshots

1. **Use Full Screen**: Maximize your browser for clean screenshots
2. **Show Real Data**: Add some sample students and attendance records
3. **Highlight Features**: Show the dark mode toggle, charts, and stats
4. **Good Lighting**: If showing camera features, use good lighting
5. **Resolution**: Use at least 1920x1080 resolution
6. **Format**: PNG format is best for screenshots

## Windows Screenshot Shortcuts

- **Full Screen**: `Windows + Print Screen`
- **Snipping Tool**: `Windows + Shift + S`
- **Game Bar**: `Windows + G` (then click camera icon)

## Alternative: Use GitHub Issues for Images

If you prefer, you can:
1. Go to your GitHub repository
2. Create a new issue
3. Drag and drop your screenshot
4. GitHub will upload it and give you a URL
5. Copy that URL and use it in README.md like:
   ```markdown
   ![Dashboard](https://user-images.githubusercontent.com/your-image-url.png)
   ```
