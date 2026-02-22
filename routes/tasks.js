const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'tasks.json');

// 工具函数
const readTasks = async () => {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeTasks([]);
      return [];
    }
    throw error;
  }
};

const writeTasks = async (tasks) => {
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2));
};

// 获取所有任务
router.get('/', async (req, res) => {
  try {
    const tasks = await readTasks();
    const { status, priority, assignedTo, projectId, page = 1, limit = 10 } = req.query;
    
    let filteredTasks = tasks;
    
    // 过滤条件
    if (status) {
      filteredTasks = filteredTasks.filter(task => task.status === status);
    }
    if (priority) {
      filteredTasks = filteredTasks.filter(task => task.priority === priority);
    }
    if (assignedTo) {
      filteredTasks = filteredTasks.filter(task => task.assignedTo === assignedTo);
    }
    if (projectId) {
      filteredTasks = filteredTasks.filter(task => task.projectId === projectId);
    }
    
    // 分页
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedTasks = filteredTasks.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: paginatedTasks,
      pagination: {
        total: filteredTasks.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(filteredTasks.length / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取任务失败', error: error.message });
  }
});

// 获取指定任务
router.get('/:id', async (req, res) => {
  try {
    const tasks = await readTasks();
    const task = tasks.find(t => t.id === req.params.id);
    
    if (!task) {
      return res.status(404).json({ success: false, message: '任务不存在' });
    }
    
    res.json({ success: true, data: task });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取任务失败', error: error.message });
  }
});

// 创建新任务
router.post('/', async (req, res) => {
  try {
    const { title, description, priority = 'medium', assignedTo, projectId, dueDate, tags = [] } = req.body;
    
    if (!title) {
      return res.status(400).json({ success: false, message: '任务标题不能为空' });
    }
    
    const tasks = await readTasks();
    const newTask = {
      id: uuidv4(),
      title,
      description: description || '',
      status: 'todo',
      priority, // low, medium, high, urgent
      assignedTo: assignedTo || null,
      projectId: projectId || null,
      dueDate: dueDate || null,
      tags,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null
    };
    
    tasks.push(newTask);
    await writeTasks(tasks);
    
    res.status(201).json({ success: true, data: newTask, message: '任务创建成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建任务失败', error: error.message });
  }
});

// 更新任务
router.put('/:id', async (req, res) => {
  try {
    const tasks = await readTasks();
    const taskIndex = tasks.findIndex(t => t.id === req.params.id);
    
    if (taskIndex === -1) {
      return res.status(404).json({ success: false, message: '任务不存在' });
    }
    
    const { title, description, status, priority, assignedTo, projectId, dueDate, tags } = req.body;
    const currentTask = tasks[taskIndex];
    
    // 更新任务字段
    const updatedTask = {
      ...currentTask,
      title: title !== undefined ? title : currentTask.title,
      description: description !== undefined ? description : currentTask.description,
      status: status !== undefined ? status : currentTask.status,
      priority: priority !== undefined ? priority : currentTask.priority,
      assignedTo: assignedTo !== undefined ? assignedTo : currentTask.assignedTo,
      projectId: projectId !== undefined ? projectId : currentTask.projectId,
      dueDate: dueDate !== undefined ? dueDate : currentTask.dueDate,
      tags: tags !== undefined ? tags : currentTask.tags,
      updatedAt: new Date().toISOString(),
      completedAt: status === 'completed' && currentTask.status !== 'completed' 
        ? new Date().toISOString() 
        : (status !== 'completed' ? null : currentTask.completedAt)
    };
    
    tasks[taskIndex] = updatedTask;
    await writeTasks(tasks);
    
    res.json({ success: true, data: updatedTask, message: '任务更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新任务失败', error: error.message });
  }
});

// 删除任务
router.delete('/:id', async (req, res) => {
  try {
    const tasks = await readTasks();
    const taskIndex = tasks.findIndex(t => t.id === req.params.id);
    
    if (taskIndex === -1) {
      return res.status(404).json({ success: false, message: '任务不存在' });
    }
    
    const deletedTask = tasks.splice(taskIndex, 1)[0];
    await writeTasks(tasks);
    
    res.json({ success: true, data: deletedTask, message: '任务删除成功' });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除任务失败', error: error.message });
  }
});

// 批量更新任务状态
router.patch('/batch-update', async (req, res) => {
  try {
    const { taskIds, updates } = req.body;
    
    if (!taskIds || !Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ success: false, message: '任务ID列表不能为空' });
    }
    
    const tasks = await readTasks();
    const updatedTasks = [];
    
    taskIds.forEach(taskId => {
      const taskIndex = tasks.findIndex(t => t.id === taskId);
      if (taskIndex !== -1) {
        tasks[taskIndex] = {
          ...tasks[taskIndex],
          ...updates,
          updatedAt: new Date().toISOString(),
          completedAt: updates.status === 'completed' && tasks[taskIndex].status !== 'completed'
            ? new Date().toISOString()
            : (updates.status !== 'completed' ? null : tasks[taskIndex].completedAt)
        };
        updatedTasks.push(tasks[taskIndex]);
      }
    });
    
    await writeTasks(tasks);
    
    res.json({ 
      success: true, 
      data: updatedTasks, 
      message: `成功更新 ${updatedTasks.length} 个任务` 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '批量更新任务失败', error: error.message });
  }
});

// 获取任务统计信息
router.get('/stats/summary', async (req, res) => {
  try {
    const tasks = await readTasks();
    
    const stats = {
      total: tasks.length,
      byStatus: {
        todo: tasks.filter(t => t.status === 'todo').length,
        inProgress: tasks.filter(t => t.status === 'in-progress').length,
        completed: tasks.filter(t => t.status === 'completed').length
      },
      byPriority: {
        low: tasks.filter(t => t.priority === 'low').length,
        medium: tasks.filter(t => t.priority === 'medium').length,
        high: tasks.filter(t => t.priority === 'high').length,
        urgent: tasks.filter(t => t.priority === 'urgent').length
      },
      overdue: tasks.filter(t => 
        t.dueDate && 
        new Date(t.dueDate) < new Date() && 
        t.status !== 'completed'
      ).length
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计信息失败', error: error.message });
  }
});

module.exports = router;