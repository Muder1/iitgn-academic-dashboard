const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const verifyIITGN = require('../middleware/auth');

const prisma = new PrismaClient();

// GET /api/records/courses
router.get('/courses', async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: {
        basket: true 
      },
      orderBy: {
        code: 'asc'
      }
    });
    res.json(courses);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch courses' });
  }
});

// POST /api/records
router.post('/', verifyIITGN, async (req, res) => {
  try {
    const { courseId, semester, grade, status, isHonors, isMinor, minorTrack } = req.body;

    const newRecord = await prisma.academicRecord.create({
      data: {
        userId: req.user.uid,
        courseId: courseId,
        semester: parseInt(semester),
        grade: grade || null,
        status: status || 'COMPLETED',
        isHonors: isHonors || false, 
        isMinor: isMinor || false,
        minorTrack: minorTrack || null   // Saving the specific minor name (e.g., "Computer Science")
      }
    });

    res.status(201).json(newRecord);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(400).json({ error: 'This course is already in your history or planner.' });
    }
    res.status(500).json({ error: 'Failed to add record' });
  }
});

// DELETE /api/records/:id
router.delete('/:id', verifyIITGN, async (req, res) => {
  try {
    const recordId = parseInt(req.params.id);
    await prisma.academicRecord.deleteMany({
      where: { id: recordId, userId: req.user.uid }
    });
    res.status(200).json({ message: 'Record deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete record' });
  }
});

// PUT /api/records/complete-bulk - Move multiple planned courses to COMPLETED
router.put('/complete-bulk', verifyIITGN, async (req, res) => {
  try {
    const { items } = req.body; // Expects [{ id, grade }, ...]

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'No courses selected to complete.' });
    }

    const validGrades = ['A+', 'A', 'A-', 'B', 'B-', 'C', 'C-', 'D', 'P', 'F'];

    await prisma.$transaction(
      items.map((item) => {
        const grade = validGrades.includes(item.grade) ? item.grade : 'A';
        const isGraded = !['P', 'F'].includes(grade);

        return prisma.academicRecord.updateMany({
          where: {
            id: item.id,
            userId: req.user.uid // Ensures users can only update their own records
          },
          data: {
            status: 'COMPLETED',
            grade,
            isGraded
          }
        });
      })
    );

    res.status(200).json({ message: `Moved ${items.length} course(s) to history.` });
  } catch (error) {
    console.error('Bulk complete error:', error);
    res.status(500).json({ error: 'Failed to complete semester.' });
  }
});

// ==========================================
// PUT /api/records/:id - Update a record
// ==========================================
router.put('/:id', verifyIITGN, async (req, res) => {
  try {
    const { grade, isGraded, isHonors, isMinor, minorTrack } = req.body;
    
    const updatedRecord = await prisma.academicRecord.update({
      where: { id: parseInt(req.params.id) }, 
      data: { 
        grade,
        isGraded,
        isHonors,      // Ensuring honors status can be toggled in edits
        isMinor,       // Boolean flag for if it counts towards a minor
        minorTrack     // String denoting which specific minor it counts towards
      }
    });
    
    res.status(200).json(updatedRecord);
  } catch (error) {
    console.error("Full edit error:", error);
    res.status(500).json({ error: 'Failed to update the course record.' });
  }
});

module.exports = router;