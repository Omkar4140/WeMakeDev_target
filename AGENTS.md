# Rules for automated fixes
- Only edit the single file and line named in the task. Change nothing else.
- Never run tests, npm or any shell command. A separate pipeline verifies the change afterwards.
- Read with read_slice (path, start_line, end_line only) and edit with apply_patch (an operations list only).
