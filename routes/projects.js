const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const DATA_FILE = path.join(__dirname, '..', 'data', 'projects.json');

// 工具函数
const readProjects = async () => {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeProjects([]);
      return [];
    }
    throw error;
  }
};

const writeProjects = async (projects) => {
  await fs.writeFile(DATA_FILE, JSON.stringify(projects, null, 2));
};

// 获取所有项目
router.get('/', async (req, res) => {
  try {
    const projects = await readProjects();
    const { status, priority, managerId, page = 1, limit = 10 } = req.query;
    
    let filteredProjects = projects;
    
    // 过滤条件
    if (status) {
      filteredProjects = filteredProjects.filter(project => project.status === status);
    }
    if (priority) {
      filteredProjects = filteredProjects.filter(project => project.priority === priority);
    }
    if (managerId) {
      filteredProjects = filteredProjects.filter(project => project.managerId === managerId);
    }
    
    // 分页
    const startIndex = (parseInt(page) - 1) * parseInt(limit);
    const endIndex = startIndex + parseInt(limit);
    const paginatedProjects = filteredProjects.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: paginatedProjects,
      pagination: {
        total: filteredProjects.length,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(filteredProjects.length / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取项目失败', error: error.message });
  }
});

// 获取指定项目
router.get('/:id', async (req, res) => {
  try {
    const projects = await readProjects();
    const project = projects.find(p => p.id === req.params.id);
    
    if (!project) {
      return res.status(404).json({ success: false, message: '项目不存在' });
    }
    
    res.json({ success: true, data: project });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取项目失败', error: error.message });
  }
});

// 创建新项目
router.post('/', async (req, res) => {
  try {
    const { 
      name, 
      description, 
      priority = 'medium', 
      managerId, 
      startDate, 
      endDate, 
      budget,
      tags = [],
      members = []
    } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, message: '项目名称不能为空' });
    }
    
    const projects = await readProjects();
    
    // 检查项目名称是否已存在
    const existingProject = projects.find(p => p.name === name);
    if (existingProject) {
      return res.status(409).json({ success: false, message: '项目名称已存在' });
    }
    
    const newProject = {
      id: uuidv4(),
      name,
      description: description || '',
      status: 'planning', // planning, active, on-hold, completed, cancelled
      priority, // low, medium, high, urgent
      managerId: managerId || null,
      members, // 数组，包含成员ID
      startDate: startDate || null,
      endDate: endDate || null,
      budget: budget || null,
      tags,
      progress: 0, // 0-100
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null
    };
    
    projects.push(newProject);
    await writeProjects(projects);
    
    res.status(201).json({ 
      success: true, 
      data: newProject, 
      message: '项目创建成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '创建项目失败', error: error.message });
  }
});

// 更新项目
router.put('/:id', async (req, res) => {
  try {
    const projects = await readProjects();
    const projectIndex = projects.findIndex(p => p.id === req.params.id);
    
    if (projectIndex === -1) {
      return res.status(404).json({ success: false, message: '项目不存在' });
    }
    
    const { 
      name, 
      description, 
      status, 
      priority, 
      managerId, 
      members,
      startDate, 
      endDate, 
      budget, 
      tags, 
      progress 
    } = req.body;
    const currentProject = projects[projectIndex];
    
    // 如果更新项目名称，检查是否与其他项目冲突
    if (name && name !== currentProject.name) {
      const conflictProject = projects.find((p, index) => 
        index !== projectIndex && p.name === name
      );
      if (conflictProject) {
        return res.status(409).json({ 
          success: false, 
          message: '项目名称已被其他项目使用' 
        });
      }
    }
    
    // 更新项目字段
    const updatedProject = {
      ...currentProject,
      name: name !== undefined ? name : currentProject.name,
      description: description !== undefined ? description : currentProject.description,
      status: status !== undefined ? status : currentProject.status,
      priority: priority !== undefined ? priority : currentProject.priority,
      managerId: managerId !== undefined ? managerId : currentProject.managerId,
      members: members !== undefined ? members : currentProject.members,
      startDate: startDate !== undefined ? startDate : currentProject.startDate,
      endDate: endDate !== undefined ? endDate : currentProject.endDate,
      budget: budget !== undefined ? budget : currentProject.budget,
      tags: tags !== undefined ? tags : currentProject.tags,
      progress: progress !== undefined ? Math.min(Math.max(progress, 0), 100) : currentProject.progress,
      updatedAt: new Date().toISOString(),
      completedAt: status === 'completed' && currentProject.status !== 'completed' 
        ? new Date().toISOString() 
        : (status !== 'completed' ? null : currentProject.completedAt)
    };
    
    projects[projectIndex] = updatedProject;
    await writeProjects(projects);
    
    res.json({ 
      success: true, 
      data: updatedProject, 
      message: '项目更新成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '更新项目失败', error: error.message });
  }
});

// 删除项目
router.delete('/:id', async (req, res) => {
  try {
    const projects = await readProjects();
    const projectIndex = projects.findIndex(p => p.id === req.params.id);
    
    if (projectIndex === -1) {
      return res.status(404).json({ success: false, message: '项目不存在' });
    }
    
    const deletedProject = projects.splice(projectIndex, 1)[0];
    await writeProjects(projects);
    
    res.json({ 
      success: true, 
      data: deletedProject, 
      message: '项目删除成功' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '删除项目失败', error: error.message });
  }
});

// 添加/移除项目成员
router.patch('/:id/members', async (req, res) => {
  try {
    const { action, userId } = req.body; // action: 'add' or 'remove'
    
    if (!action || !userId) {
      return res.status(400).json({ 
        success: false, 
        message: '操作类型和用户ID不能为空' 
      });
    }
    
    const projects = await readProjects();
    const projectIndex = projects.findIndex(p => p.id === req.params.id);
    
    if (projectIndex === -1) {
      return res.status(404).json({ success: false, message: '项目不存在' });
    }
    
    const project = projects[projectIndex];
    
    if (action === 'add') {
      if (!project.members.includes(userId)) {
        project.members.push(userId);
      }
    } else if (action === 'remove') {
      project.members = project.members.filter(id => id !== userId);
    } else {
      return res.status(400).json({ 
        success: false, 
        message: '无效的操作类型，支持 add 或 remove' 
      });
    }
    
    project.updatedAt = new Date().toISOString();
    projects[projectIndex] = project;
    await writeProjects(projects);
    
    res.json({ 
      success: true, 
      data: project, 
      message: `成功${action === 'add' ? '添加' : '移除'}项目成员` 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: '操作项目成员失败', error: error.message });
  }
});

// 获取项目统计信息
router.get('/stats/summary', async (req, res) => {
  try {
    const projects = await readProjects();
    
    const stats = {
      total: projects.length,
      byStatus: {
        planning: projects.filter(p => p.status === 'planning').length,
        active: projects.filter(p => p.status === 'active').length,
        onHold: projects.filter(p => p.status === 'on-hold').length,
        completed: projects.filter(p => p.status === 'completed').length,
        cancelled: projects.filter(p => p.status === 'cancelled').length
      },
      byPriority: {
        low: projects.filter(p => p.priority === 'low').length,
        medium: projects.filter(p => p.priority === 'medium').length,
        high: projects.filter(p => p.priority === 'high').length,
        urgent: projects.filter(p => p.priority === 'urgent').length
      },
      averageProgress: projects.length > 0 
        ? Math.round(projects.reduce((sum, p) => sum + p.progress, 0) / projects.length)
        : 0,
      overdue: projects.filter(p => 
        p.endDate && 
        new Date(p.endDate) < new Date() && 
        p.status !== 'completed' && 
        p.status !== 'cancelled'
      ).length
    };
    
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: '获取统计信息失败', error: error.message });
  }
});

module.exports = router;